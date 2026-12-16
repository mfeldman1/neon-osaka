export const brandNames=['TATA','Amul','Parle-G','Thums Up','BRITANNIA','Jio','airtel','MARUTI SUZUKI','Mahindra','Kingfisher','मुंबई मेरी जान','रात की रफ़्तार'];
export function makeMumbaiAtlas(api){return api.makeCanvasTexture(2048,2048,c=>{
  const names=[...brandNames,'अमृत चहा','दादर फूल बाजार','COLABA CAUSEWAY','समुद्र दर्शन','MARINE DRIVE','GATEWAY OF INDIA','TAJ MAHAL PALACE','CSMT · मुंबई','BANDRA–WORLI SEA LINK','DADAR / दादर','किराणा भंडार','इराणी कॅफे','श्री गणेश वडापाव','MUMBAI · मुंबई','QUEEN’S NECKLACE','BEST · बेस्ट','TAXI / टॅक्सी','कटिंग चहा','मुंबई लोकल','महादेव मेडिकल'];
  const bg=['#e9e7de','#fcf5d9','#f5cc67','#173d75','#bd302e','#194da7','#b52528','#f3f1e6','#9c232a','#b3232a','#e6ab4e','#1d3449'];
  const ink=['#145aa0','#be252a','#a22223','#ffffff','#ffffff','#ffffff','#ffffff','#174a81','#ffffff','#ffffff','#472333','#f5d480'];
  names.forEach((name,i)=>{c.save();c.translate(i%4*512,Math.floor(i/4)*256);c.fillStyle=bg[i]||(['#e8d7ac','#304c38','#773f30'][i%3]);c.fillRect(0,0,512,256);c.strokeStyle=i>15?'#b99d62':'#e8d9b0';c.lineWidth=8;c.strokeRect(7,7,498,242);
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink[i]||'#fff2cc';c.font=`900 ${i===7?42:64}px sans-serif`;c.fillText(name,256,i<12?85:111,480);
    c.font='600 23px sans-serif'; const lines=['Connecting aspirations','अमूल · The Taste of India','बचपन का साथी · Original Gluco','Taste the thunder','Good Day · रोज़ कुछ नया','Digital life · जियो','हर एक फ्रेंड ज़रूरी होता है','WAY OF LIFE!','Rise · हर सफ़र में साथ','The King of Good Times','A MONSOON PICTURES FILM','A SAPNA FILMS PRODUCTION'];c.fillText(lines[i]||(['मुंबई · महाराष्ट्र','SINCE 1936 · मुंबई','चला मुंबई!'][i%3]),256,212,470);
    if(i===1){ // Hand-drawn dairy mascot: blue bob, red spotted dress, butter toast.
      c.fillStyle='#263b76';c.beginPath();c.arc(97,151,31,0,7);c.fill();c.fillStyle='#efbd91';c.beginPath();c.arc(100,155,23,0,7);c.fill();c.fillStyle='#fbf4db';c.fillRect(73,174,56,29);c.fillStyle='#cd343d';for(let k=0;k<7;k++){c.beginPath();c.arc(79+k%4*13,179+Math.floor(k/4)*15,4,0,7);c.fill();}c.fillStyle='#292220';c.fillRect(91,151,3,3);c.fillRect(107,151,3,3);c.fillStyle='#d79945';c.fillRect(131,165,32,23);c.fillStyle='#ffe68a';c.fillRect(135,166,24,8);}
    else if(i===2||i===4){c.fillStyle='#e8bf70';for(let k=0;k<4;k++){c.fillRect(180+k*39,125,33,52);c.strokeStyle='#b98a43';c.lineWidth=2;c.strokeRect(183+k*39,129,27,44);}}
    else if(i===3||i===9){c.fillStyle=i===3?'#ad2627':'#d1ae55';c.fillRect(238,121,34,56);c.fillRect(246,106,18,22);c.fillStyle='#f8f1d7';c.fillRect(239,139,32,22);}
    else if(i===0){c.strokeStyle='#1263a2';c.lineWidth=9;c.beginPath();c.ellipse(256,149,56,28,0,0,7);c.stroke();c.beginPath();c.moveTo(212,134);c.lineTo(300,134);c.moveTo(256,134);c.lineTo(256,171);c.stroke();}
    else if(i===5){c.fillStyle='#f7f5e9';c.font='bold 55px sans-serif';c.fillText('4G / 5G',256,156);}
    else if(i===10||i===11){const g=c.createLinearGradient(130,120,380,190);g.addColorStop(0,'#e48143');g.addColorStop(1,'#222b41');c.fillStyle=g;c.fillRect(140,121,230,65);c.fillStyle='#172330';for(let k=0;k<2;k++){c.beginPath();c.arc(217+k*72,140,13,0,7);c.fill();c.fillRect(203+k*72,151,28,35);}}
    else if(i<10){c.fillStyle=ink[i]||'#eee2c3';c.font='italic bold 32px sans-serif';c.fillText(i===8?'SCORPIO N':i===7?'SWIFT':'मुंबई',256,154);}
    c.restore();
  });
});}
