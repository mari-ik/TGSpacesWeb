import base64
import hashlib
import gzip
import hmac
import http.client
import json
import sys
import tempfile
import threading
import time
import unittest
import urllib.parse
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server


class PrototypeContract(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.previous_data = server.DATA
        server.DATA = Path(cls.temp.name)
        server.init_db()
        cls.http = server.ThreadingHTTPServer(('127.0.0.1', 0), server.Handler)
        cls.thread = threading.Thread(target=cls.http.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.http.shutdown()
        cls.http.server_close()
        server.DATA = cls.previous_data
        cls.temp.cleanup()

    def request(self, method, path, data=None, cookie=None, origin=None, extra_headers=None):
        client = http.client.HTTPConnection('127.0.0.1', self.http.server_port)
        headers = {'Content-Type':'application/json'}
        if cookie: headers['Cookie'] = cookie
        if origin: headers['Origin'] = origin
        if extra_headers: headers.update(extra_headers)
        client.request(method, path, json.dumps(data) if data is not None else None, headers)
        response = client.getresponse()
        status, response_headers, raw = response.status, dict(response.getheaders()), response.read()
        client.close()
        if response_headers.get('Content-Type','').startswith('application/json'):
            if response_headers.get('Content-Encoding') == 'gzip':
                raw = gzip.decompress(raw)
            return status, response_headers, json.loads(raw)
        return status, response_headers, raw

    def test_connections_close_and_failed_transactions_roll_back(self):
        with self.assertRaisesRegex(ValueError, 'rollback'):
            with server.connect() as db:
                db.execute("INSERT INTO sessions VALUES('rollback', 'test', 0)")
                raise ValueError('rollback')
        with self.assertRaises(server.sqlite3.ProgrammingError):
            db.execute('SELECT 1')
        with server.connect() as reopened:
            self.assertIsNone(reopened.execute("SELECT 1 FROM sessions WHERE token_hash='rollback'").fetchone())

    def test_cached_fixtures_are_independent_for_every_user(self):
        first, second = server.initial_state(), server.initial_state()
        first['profile']['name'] = 'Changed'
        first['spaces'][0]['hub']['folders'].clear()
        self.assertEqual(second['profile']['name'], 'Лина Орлова')
        self.assertTrue(second['spaces'][0]['hub']['folders'])

    def test_static_gzip_conditional_requests_and_head(self):
        code, headers, raw = self.request('GET', '/styles.css', extra_headers={'Accept-Encoding':'gzip'})
        self.assertEqual(code, 200)
        self.assertEqual(headers['Content-Encoding'], 'gzip')
        self.assertEqual(headers['Vary'], 'Accept-Encoding')
        expected = (server.WEB / 'styles.css').read_bytes()
        self.assertEqual(gzip.decompress(raw), expected)
        self.assertLess(len(raw), len(expected) // 2)
        code, plain_headers, plain = self.request('GET', '/styles.css', extra_headers={'Accept-Encoding':'gzip;q=0, *;q=1'})
        self.assertEqual(plain, expected)
        self.assertNotIn('Content-Encoding', plain_headers)
        code, cached_headers, cached = self.request('GET', '/styles.css', extra_headers={'If-None-Match':headers['ETag']})
        self.assertEqual(code, 304)
        self.assertEqual(cached, b'')
        self.assertEqual(cached_headers['ETag'], headers['ETag'])
        code, head_headers, head = self.request('HEAD', '/styles.css')
        self.assertEqual(code, 200)
        self.assertEqual(head, b'')
        self.assertEqual(int(head_headers['Content-Length']), len(expected))

    def session(self):
        code, headers, result = self.request('POST','/api/session',{})
        self.assertEqual(code,200)
        self.assertIn('HttpOnly',headers['Set-Cookie'])
        return headers['Set-Cookie'].split(';',1)[0], result

    def test_api_compression_preserves_content_and_private_cache_policy(self):
        cookie, _ = self.session()
        code, plain_headers, plain = self.request('GET', '/api/state', cookie=cookie)
        self.assertEqual(code, 200)
        code, zipped_headers, zipped = self.request('GET', '/api/state', cookie=cookie, extra_headers={'Accept-Encoding': 'gzip'})
        self.assertEqual(code, 200)
        self.assertEqual(zipped, plain)
        self.assertEqual(zipped_headers['Content-Encoding'], 'gzip')
        self.assertEqual(zipped_headers['Cache-Control'], 'no-store')
        self.assertEqual(zipped_headers['Vary'], 'Accept-Encoding')
        self.assertLess(int(zipped_headers['Content-Length']), int(plain_headers['Content-Length']) // 2)
        _, disabled_headers, disabled = self.request('GET', '/api/state', cookie=cookie, extra_headers={'Accept-Encoding': 'gzip;q=0, *;q=1'})
        self.assertNotIn('Content-Encoding', disabled_headers)
        self.assertEqual(disabled, plain)
        _, static_headers, _ = self.request('GET', '/styles.css?v=178')
        self.assertEqual(static_headers['Cache-Control'], 'public, max-age=31536000, immutable')

    def test_every_boot_resets_demo_actions_and_keeps_sessions_isolated(self):
        cookie, first = self.session()
        baseline = server.initial_state()
        self.assertTrue(first['ephemeral'])
        self.assertEqual(first['version'], 0)
        first['state']['profile']['name'] = 'Изменённое имя'
        space = next(s for s in first['state']['spaces'] if s['id'] == 'design')
        space.update(membership='none', role='')
        first['state']['notes'].append({'id':'session-note', 'text':'Only this launch'})
        self.assertEqual(self.request('PUT', '/api/state', first, cookie)[0], 200)
        _, _, loaded = self.request('GET', '/api/state', cookie=cookie)
        self.assertEqual(loaded['state'], baseline)
        self.assertEqual(loaded['version'], 0)
        self.assertTrue(loaded['ephemeral'])
        code, headers, reopened = self.request('POST', '/api/session', {}, cookie)
        self.assertEqual(code, 200)
        self.assertNotEqual(headers['Set-Cookie'].split(';', 1)[0], cookie)
        self.assertEqual(reopened['state'], baseline)
        self.assertEqual(reopened['version'], 0)
        other_cookie, other = self.session()
        self.assertNotEqual(cookie, other_cookie)
        self.assertEqual(other['state'], baseline)

    def test_legacy_put_accepts_local_changes_without_writing_user_state(self):
        with server.connect() as db:
            before = [tuple(row) for row in db.execute('SELECT * FROM users ORDER BY user_key')]
        cookie, payload = self.session()
        payload['state']['messages']['artem'] += [
            {'id':'typed-test', 'text':'Temporary send', 'own':True},
            {'id':'attached-test', 'image':'/uploads/test-image', 'own':True},
        ]
        payload['state']['messages']['artem:topic'] = [{'id':'forwarded-test', 'text':'Forward', 'own':True}]
        payload['state']['notes'].append({'id':'saved-test', 'text':'Temporary note'})
        for _ in range(2):
            code, _, result = self.request('PUT', '/api/state', payload, cookie)
            self.assertEqual(code, 200)
            self.assertTrue(result['ephemeral'])
            self.assertEqual(result['version'], payload['version'] + 1)
            payload['version'] = result['version']
        with server.connect() as db:
            after = [tuple(row) for row in db.execute('SELECT * FROM users ORDER BY user_key')]
        self.assertEqual(after, before)
        _, _, loaded = self.request('GET', '/api/state', cookie=cookie)
        self.assertEqual(loaded['state'], server.initial_state())
        payload['version'] = -1
        self.assertEqual(self.request('PUT', '/api/state', payload, cookie)[0], 400)

    def test_legacy_user_state_is_not_loaded_migrated_or_removed(self):
        cookie, initial = self.session()
        old = initial['state']
        old['settings']['schemaVersion'] = 1
        old['profile']['name'] = 'Сохранённый профиль'
        old['messages']['artem'].append({'id':'old-message','text':'Legacy content','own':True})
        encoded = json.dumps(old, ensure_ascii=False)
        token_hash = hashlib.sha256(cookie.split('=', 1)[1].encode()).hexdigest()
        with server.connect() as db:
            user_key = db.execute('SELECT user_key FROM sessions WHERE token_hash=?', (token_hash,)).fetchone()['user_key']
            db.execute('INSERT INTO users VALUES(?,?,?,?)', (user_key, encoded, 10, 123))
        server.init_db()
        code, _, reopened = self.request('POST', '/api/session', {}, cookie)
        self.assertEqual(code, 200)
        self.assertEqual(reopened['state'], server.initial_state())
        self.assertEqual(reopened['version'], 0)
        with server.connect() as db:
            stored = db.execute('SELECT state,version,updated_at FROM users WHERE user_key=?', (user_key,)).fetchone()
        self.assertEqual(tuple(stored), (encoded, 10, 123))

    def test_state_needs_session_and_same_origin(self):
        self.assertEqual(self.request('GET','/api/state')[0],401)
        self.assertEqual(self.request('POST','/api/session',{},origin='https://unrelated.example')[0],403)

    def test_participant_cannot_assign_their_own_role(self):
        cookie, payload = self.session()
        space = next(s for s in payload['state']['spaces'] if s['id'] == 'astra-team')
        space['role'] = 'Владелец'
        self.assertEqual(self.request('PUT', '/api/state', payload, cookie)[0], 403)
        space['membership'] = 'owner'
        self.assertEqual(self.request('PUT', '/api/state', payload, cookie)[0], 403)
        _, _, loaded = self.request('GET', '/api/state', cookie=cookie)
        self.assertEqual(next(s for s in loaded['state']['spaces'] if s['id'] == 'astra-team')['role'], 'Ведущий дизайнер')
        owned = next(s for s in loaded['state']['spaces'] if s['id'] == 'personal')
        owned['role'] = 'Создатель'
        self.assertEqual(self.request('PUT', '/api/state', loaded, cookie)[0], 200)

    def test_public_space_self_join_never_grants_admin(self):
        old = {'id':'open', 'visibility':'public', 'membership':'none', 'role':'', 'roleId':'personal'}
        self.assertFalse(server.valid_space_role_changes([old], [{**old, 'membership':'admin', 'role':'Администратор'}]))
        self.assertTrue(server.valid_space_role_changes([old], [{**old, 'membership':'member', 'role':'Участник'}]))
        private = {**old, 'visibility':'private'}
        self.assertFalse(server.valid_space_role_changes([private], [{**private, 'membership':'member', 'role':'Участник'}]))
        self.assertFalse(server.valid_space_role_changes([private], [{**private, 'visibility':'public'}]))

    def test_self_withdrawal_cannot_restore_privileged_role(self):
        old = {'id':'open', 'visibility':'public', 'membership':'member', 'role':'Участник', 'roleId':'personal'}
        withdrawn = {**old, 'membership':'none', 'role':''}
        self.assertTrue(server.valid_space_role_changes([old], [withdrawn]))
        self.assertFalse(server.valid_space_role_changes([withdrawn], [{**old, 'membership':'admin', 'role':'Администратор'}]))
        self.assertTrue(server.valid_space_role_changes([withdrawn], [old]))

    def test_private_files_and_traversal_are_not_served(self):
        for path in ('/server.py','/secrets/telegram.env','/../server.py','/%2e%2e/server.py','/.git/config'):
            self.assertEqual(self.request('GET',path)[0],404,path)

    def test_telegram_signature_and_freshness(self):
        token = 'test-only-not-a-real-token'
        fields = {'auth_date':str(int(time.time())),'user':json.dumps({'id':1729})}
        check = '\n'.join(k+'='+fields[k] for k in sorted(fields))
        secret = hmac.digest(b'WebAppData',token.encode(),'sha256')
        fields['hash'] = hmac.new(secret,check.encode(),hashlib.sha256).hexdigest()
        payload = urllib.parse.urlencode(fields)
        self.assertEqual(server.validate_telegram(payload,token)['id'],1729)
        with self.assertRaises(ValueError):server.validate_telegram(payload+'x',token)
        with self.assertRaises(ValueError):server.validate_telegram(payload,token,now=int(time.time())+90000)
        with patch.object(server,'bot_token',return_value=token):
            code, headers, opened = self.request('POST','/api/session',{'initData':payload})
            self.assertEqual(code,200)
            self.assertEqual(opened['mode'],'telegram')
            self.assertTrue(opened['ephemeral'])
            cookie = headers['Set-Cookie'].split(';',1)[0]
            code, _, reopened = self.request('POST','/api/session',{'initData':payload},cookie)
            self.assertEqual(code,200)
            self.assertEqual(reopened['state'],server.initial_state())
            self.assertEqual(reopened['version'],0)
            self.assertEqual(self.request('POST','/api/session',{'initData':payload+'x'})[0],401)

    def test_upload_is_scoped_to_its_session(self):
        cookie, _ = self.session()
        raw = b'\x89PNG\r\n\x1a\n'+b'test-payload'
        code, _, upload = self.request('POST','/api/upload',{'name':'image.png','data':base64.b64encode(raw).decode()},cookie)
        self.assertEqual(code,201)
        self.assertEqual(self.request('GET',upload['url'],cookie=cookie)[0],200)
        code, headers, reopened = self.request('POST','/api/session',{},cookie)
        self.assertEqual(code,200)
        self.assertEqual(reopened['state'],server.initial_state())
        renewed_cookie = headers['Set-Cookie'].split(';',1)[0]
        self.assertEqual(self.request('GET',upload['url'],cookie=renewed_cookie)[0],200)
        other, _ = self.session()
        self.assertEqual(self.request('GET',upload['url'],cookie=other)[0],404)
        bad = base64.b64encode(b'<script>not an image</script>').decode()
        self.assertEqual(self.request('POST','/api/upload',{'data':bad},cookie)[0],400)


if __name__ == '__main__':
    unittest.main()
