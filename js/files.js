"use strict";
function fileIcon(name){
  const ext=fileExt(name);
  return {html:"</>",css:"#",js:"JS",py:"PY",txt:"TXT",json:"{}",md:"MD"}[ext]||"FILE";
}
function highlightCode(code){
  const escHtml=function(t){return String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");};
  const pattern=/(\/\/[^\n]*|#[^\n]*|<!--[\s\S]*?-->)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(const|let|var|function|return|if|else|for|while|class|new|await|async|def|import|from|print|True|False|None|true|false|null)\b|\b(\d+(?:\.\d+)?)\b|(<\/?[a-zA-Z][^>\s]*)/g;
  let out="",last=0,m;
  const src=String(code||"");
  while((m=pattern.exec(src))!==null){
    out+=escHtml(src.slice(last,m.index));
    const cls=m[1]?"tok-com":m[2]?"tok-str":m[3]?"tok-kw":m[4]?"tok-num":"tok-tag";
    out+='<span class="'+cls+'">'+escHtml(m[0])+'</span>';
    last=m.index+m[0].length;
  }
  return out+escHtml(src.slice(last))+"\n";
}

/* ================= File manager (pure helpers, tested) ================= */
const FILE_TYPES=["html","css","js","py","txt","json","md"];
function fileExt(name){const m=/\.([a-z0-9]+)$/i.exec(String(name||""));return m?m[1].toLowerCase():"txt";}
function cleanFileName(name){
  let n=String(name||"").trim().replace(/[\\/:*?"<>|]/g,"-");
  if(!n)n="untitled.txt";
  if(!/\.[a-z0-9]+$/i.test(n))n+=".txt";
  return n;
}
function cleanFolder(folder){return String(folder||"").trim().replace(/^\/+|\/+$/g,"").replace(/[\\:*?"<>|]/g,"-");}
function makeFile(name,folder,content,now,id){
  return{id:id||("f"+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36)),
    name:cleanFileName(name),folder:cleanFolder(folder),content:String(content||""),
    updated:now||Date.now()};
}
function uniqueFileName(files,name,folder){
  name=cleanFileName(name);folder=cleanFolder(folder);
  const taken={};files.forEach(function(f){if(cleanFolder(f.folder)===folder)taken[f.name.toLowerCase()]=true;});
  if(!taken[name.toLowerCase()])return name;
  const dot=name.lastIndexOf("."),base=name.slice(0,dot),ext=name.slice(dot);
  let i=2;while(taken[(base+" ("+i+")"+ext).toLowerCase()])i++;
  return base+" ("+i+")"+ext;
}
function addFile(files,file){
  const copy=Object.assign({},file);
  copy.name=uniqueFileName(files,copy.name,copy.folder);
  return files.concat([copy]);
}
function renameFile(files,id,name,folder){
  return files.map(function(f){
    if(f.id!==id)return f;
    const others=files.filter(function(x){return x.id!==id;});
    return Object.assign({},f,{name:uniqueFileName(others,name,folder),folder:cleanFolder(folder),updated:Date.now()});
  });
}
function duplicateFile(files,id,now,newId){
  const src=files.find(function(f){return f.id===id;});
  if(!src)return files.slice();
  const dot=src.name.lastIndexOf(".");
  const copyName=src.name.slice(0,dot)+" copy"+src.name.slice(dot);
  return addFile(files,makeFile(copyName,src.folder,src.content,now,newId));
}
function deleteFile(files,id){return files.filter(function(f){return f.id!==id;});}
const CRC_TABLE=(function(){
  const table=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;table[n]=c>>>0;}
  return table;
})();
function crc32(bytes){
  let crc=0xFFFFFFFF;
  for(let i=0;i<bytes.length;i++)crc=CRC_TABLE[(crc^bytes[i])&255]^(crc>>>8);
  return (crc^0xFFFFFFFF)>>>0;
}
function utf8Bytes(str){
  if(typeof TextEncoder!=="undefined")return new TextEncoder().encode(str);
  const bin=unescape(encodeURIComponent(str));const out=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);
  return out;
}
function zipBytes(files){
  const chunks=[],central=[];let offset=0;
  function u16(v){return new Uint8Array([v&255,(v>>8)&255]);}
  function u32(v){return new Uint8Array([v&255,(v>>8)&255,(v>>16)&255,(v>>24)&255]);}
  function push(arr){chunks.push(arr);offset+=arr.length;}
  files.forEach(function(f){
    const path=(cleanFolder(f.folder)?cleanFolder(f.folder)+"/":"")+cleanFileName(f.name);
    const nameBytes=utf8Bytes(path),data=utf8Bytes(f.content||""),crc=crc32(data);
    const localOffset=offset;
    push(u32(0x04034b50));push(u16(20));push(u16(0x0800));push(u16(0));
    push(u16(0));push(u16(0x21));push(u32(crc));push(u32(data.length));push(u32(data.length));
    push(u16(nameBytes.length));push(u16(0));push(nameBytes);push(data);
    central.push({nameBytes:nameBytes,crc:crc,size:data.length,offset:localOffset});
  });
  const centralStart=offset;
  central.forEach(function(c){
    push(u32(0x02014b50));push(u16(20));push(u16(20));push(u16(0x0800));push(u16(0));
    push(u16(0));push(u16(0x21));push(u32(c.crc));push(u32(c.size));push(u32(c.size));
    push(u16(c.nameBytes.length));push(u16(0));push(u16(0));push(u16(0));push(u16(0));
    push(u32(0));push(u32(c.offset));push(c.nameBytes);
  });
  const centralSize=offset-centralStart;
  push(u32(0x06054b50));push(u16(0));push(u16(0));push(u16(central.length));push(u16(central.length));
  push(u32(centralSize));push(u32(centralStart));push(u16(0));
  const out=new Uint8Array(offset);let pos=0;
  chunks.forEach(function(c){out.set(c,pos);pos+=c.length;});
  return out;
}

/* ================= Projects (hosting) pure helpers ================= */
