import {i18nText} from './i18n.js?v=233';
const validSide = side => side === 0 || side === 1;
const count = value => Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;

export function initializePerspectives(short) {
 if (short?.format !== 'perspectives') return;
 const first = short.slides?.[0];
 if (short.slides?.length === 1 && (first.views || first.choices)?.length >= 2) {
  const views = first.views || first.choices.map(v => ({title:v.text, argument:v.detail}));
  short.previousPerspectiveSlide ||= structuredClone(first);
  const {views:unusedViews, choices:unusedChoices, ...cover} = first;
  short.slides = [{...cover, label:i18nText('Тема')}, ...views.slice(0, 2).map((view, i) => ({
   ...view, label:i18nText('Взгляд ') + (i + 1), tone:i ? 'second' : 'first', title:view.title,
   body:view.summary || '', argument:view.argument || '', quote:view.example || '', sources:first.sources || [],
   detail:[view.summary,view.argument,view.example].filter(Boolean).join('\n\n'),
  }))];
 }
 short.perspectiveVotes = [count(short.perspectiveVotes?.[0]), count(short.perspectiveVotes?.[1])];
 if (!validSide(short.perspectiveVote)) delete short.perspectiveVote;
}

export function perspectiveResults(short) {
 const counts = [count(short.perspectiveVotes?.[0]), count(short.perspectiveVotes?.[1])];
 const total = counts[0] + counts[1], first = total ? Math.round(100 * counts[0] / total) : 0;
 return {counts, total, choice:validSide(short.perspectiveVote) ? short.perspectiveVote : null, percentages:total ? [first, 100 - first] : [0, 0]};
}

export function choosePerspective(short, side) {
 if (short?.format !== 'perspectives' || !validSide(side)) return false;
 initializePerspectives(short);
 const result = perspectiveResults(short);
 if (result.choice === side) return false;
 if (result.choice !== null) result.counts[result.choice] = Math.max(0, result.counts[result.choice] - 1);
 result.counts[side]++;
 short.perspectiveVotes = result.counts;
 short.perspectiveVote = side;
 return true;
}
