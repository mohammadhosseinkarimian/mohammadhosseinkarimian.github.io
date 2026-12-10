export function fitArena(width,height){
 const w=Math.max(1,Math.min(width,height*16/9))
 return {width:w,height:w*9/16}
}
