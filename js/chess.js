"use strict";
const PIECES={K:"King",Q:"Queen",R:"Rook",B:"Bishop",N:"Knight",P:"Pawn",k:"King",q:"Queen",r:"Rook",b:"Bishop",n:"Knight",p:"Pawn"};
const PIECE_PATHS={
  p:["M22.5 9a6 6 0 1 1 0 12 6 6 0 0 1 0-12z","M15 36c0-6 3.5-9 7.5-9s7.5 3 7.5 9z","M11 40h23v-4H11z"],
  r:["M12 8h5v5h4V8h3v5h4V8h5v9l-3 3v12h4v8H11v-8h4V20l-3-3z"],
  n:["M14 40v-6c0-4 2-6 5-8l-4-3c-1-4 1-8 5-10l3-4 3 3c5 1 8 5 8 11v17z","M19 15a2 2 0 1 0 .01 0z"],
  b:["M22.5 5l4 6c4 3 6 7 6 11a10 10 0 0 1-20 0c0-4 2-8 6-11z","M13 36h19l2 5H11z","M18 18l9 8M27 18l-9 8"],
  q:["M8 14l7 6 3-11 4.5 8L27 9l3 11 7-6-3 19H11z","M11 38h23v-5H11z"],
  k:["M20 5h5v5h5v5h-5v4c6 1 10 5 10 10H10c0-5 4-9 10-10v-4h-5v-5h5z","M11 38h23v-5H11z"]
};
function pieceColors(p){
  const white=!!p&&p===p.toUpperCase();
  return white?{fill:"#ffffff",stroke:"#111111"}:{fill:"#111111",stroke:"#f8fafc"};
}
function pieceSvg(p,size){
  const paths=PIECE_PATHS[String(p||"").toLowerCase()]||[];
  const colors=pieceColors(p);
  const sz=size||45;
  return '<svg viewBox="0 0 45 45" width="'+sz+'" height="'+sz+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'
    +(p&&p===p.toUpperCase()?"White ":"Black ")+(PIECES[p]||"piece")+'">'
    +paths.map(function(d){
      return '<path d="'+d+'" fill="'+colors.fill+'" stroke="'+colors.stroke+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
    }).join("")+"</svg>";
}
function drawChessPiece(ctx,p,x,y,size){
  const paths=PIECE_PATHS[String(p||"").toLowerCase()]||[];
  if(!paths.length||typeof Path2D==="undefined")return;
  const colors=pieceColors(p),scale=(size||32)/45;
  ctx.save();
  ctx.translate(x,y);ctx.scale(scale,scale);
  ctx.fillStyle=colors.fill;ctx.strokeStyle=colors.stroke;
  ctx.lineWidth=2;ctx.lineJoin="round";ctx.lineCap="round";
  paths.forEach(function(d){const path=new Path2D(d);ctx.fill(path);ctx.stroke(path);});
  ctx.restore();
}
const CHESS_START_FEN="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
function chessStartBoard(){
  return [
    ["r","n","b","q","k","b","n","r"],
    ["p","p","p","p","p","p","p","p"],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["P","P","P","P","P","P","P","P"],
    ["R","N","B","Q","K","B","N","R"]
  ];
}
function boardToFen(board,turn){
  const rows=(board||[]).map(function(row){
    let out="",empty=0;
    (row||[]).forEach(function(p){
      if(!p){empty++;return;}
      if(empty){out+=empty;empty=0;}
      out+=p;
    });
    if(empty)out+=empty;
    return out;
  });
  return rows.join("/")+" "+(turn==="b"?"b":"w")+" KQkq - 0 1";
}
