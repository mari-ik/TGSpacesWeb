export function floatingDialogPosition(viewport,box,anchor=null){
 const margin=16,gap=10,left=viewport.left||0,top=viewport.top||0;
 const width=Math.max(0,Math.min(box.width,viewport.width-margin*2));
 const height=Math.max(0,Math.min(box.height,viewport.height-margin*2));
 const clamp=(n,a,b)=>Math.max(a,Math.min(n,Math.max(a,b)));
 let x=left+(viewport.width-width)/2,y=top+(viewport.height-height)/2;
 if(anchor){
  x=anchor.right-width;
  if(anchor.bottom+gap+height<=top+viewport.height-margin)y=anchor.bottom+gap;
  else if(anchor.top-gap-height>=top+margin)y=anchor.top-gap-height;
 }
 return {left:clamp(x,left+margin,left+viewport.width-width-margin),top:clamp(y,top+margin,top+viewport.height-height-margin),maxHeight:Math.max(0,viewport.height-margin*2),maxWidth:Math.max(0,viewport.width-margin*2)};
}
