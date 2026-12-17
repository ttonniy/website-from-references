import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, extname } from 'node:path';

// Render all layers from a single frame on an isolated blank tab. The target page
// never receives the local reference, and its layout and scripts stay untouched.
export async function saveOverlays(page, report, outDir, refImage) {
  mkdirSync(outDir, { recursive: true });
  const path = name => join(outDir, report.width + '-' + name + '.jpg');
  const data = await page.screenshot({path: path('clean'), fullPage:true, quality:92});
  const tab = await page.browser.newPage({width:800,height:600});
  try {
    await tab.eval(async ({data, report}) => {
      async function load(uri) {
        const image = new Image();
        image.src = uri;
        await image.decode();
        return image;
      }
      const page = await load('data:image/jpeg;base64,' + data);
      function render(kind, ref) {
        const canvas = document.createElement('canvas');
        const col = Math.min(1600,report.width);
        const scale = page.naturalWidth / report.width;
        const height = Math.min(report.height,page.naturalHeight/scale);
        const rh = ref ? ref.naturalHeight * col / ref.naturalWidth : 0;
        canvas.width = ref ? 2*col+20 : report.width;
        canvas.height = Math.min(16000,Math.ceil(ref ? 44+Math.max(rh,height*col/report.width) : height));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#171a24';
        ctx.fillRect(0,0,canvas.width,canvas.height);
        function draw(image,grid,x,y,width,h) {
          ctx.save();
          ctx.translate(x,y);
          ctx.beginPath(); ctx.rect(0,0,width,h); ctx.clip();
          ctx.drawImage(image,0,0,width,h);
          if (!grid) {ctx.restore();return;}
          const ratio = width/grid.width;
          ctx.scale(ratio,ratio);
          const H = h/ratio;
          const {columns,margin,gutter,baseline,axes=[]} = grid;
          const w = (grid.width-2*margin-(columns-1)*gutter)/columns;
          ctx.fillStyle='rgba(0,169,255,.13)';
          for(let i=0;i<columns;i++)ctx.fillRect(margin+i*(w+gutter),0,w,H);
          ctx.fillStyle='rgba(0,88,215,.22)';
          if(baseline>=1)for(let y=0;y<H;y+=baseline)ctx.fillRect(0,y,grid.width,1/ratio);
          ctx.fillStyle='rgba(0,85,208,.88)';
          if(grid.rows&&grid.rows.height>=1&&grid.rows.gap>=0){
            const {height,gap,origin}=grid.rows;
            ctx.fillStyle='rgba(195,40,120,.72)';
            for(let y=origin;y<H;y+=height+gap){
              ctx.fillRect(0,y,grid.width,1.5/ratio);
              ctx.fillRect(0,y+height,grid.width,1/ratio);
            }
          }
          if(grid.horizontalAxes){
            ctx.fillStyle='rgba(195,40,120,.72)';
            for(const y of grid.horizontalAxes)ctx.fillRect(0,y,grid.width,1.5/ratio);
          }
          const edges = Array.from({length:columns},(_,i)=>margin+i*(w+gutter));
          for(const a of new Set([...axes,...edges,...edges.map(e=>e+w)]))ctx.fillRect(a,0,1/ratio,H);
          ctx.restore();
        }
        if(ref){
          ctx.fillStyle='white';ctx.font='bold 15px sans-serif';
          ctx.fillText(report.reference?'REFERENCE':'REFERENCE · IMAGE ONLY',12,28);
          ctx.fillText('PAGE · '+report.width+' px',col+32,28);
          draw(ref,report.reference,0,44,col,rh);
          draw(page,report,col+20,44,col,height*col/report.width);
        } else draw(page,report,0,0,report.width,height);
        if(kind==='issues'){
          ctx.font='bold 13px sans-serif';ctx.lineWidth=2;
          report.issues.forEach(({x,y,w,h,message},i)=>{
            if(![x,y,w,h].every(Number.isFinite))return;
            ctx.strokeStyle='#e41449';ctx.strokeRect(x,y,w,h);
            const label = (i+1)+'  '+message;
            const size = Math.min(canvas.width,ctx.measureText(label).width+14);
            const left = Math.max(0,Math.min(x,canvas.width-size));
            const top = Math.max(0,Math.min(canvas.height-22,y>=22?y-22:y));
            ctx.fillStyle='#b90036';ctx.fillRect(left,top,size,22);
            ctx.fillStyle='white';ctx.fillText(label,left+7,top+16,size-14);
          });
        }
        const jpeg = canvas.toDataURL('image/jpeg',.92);
        if(!jpeg.startsWith('data:image/jpeg;base64,'))throw Error('Overlay canvas exceeds browser limits');
        return jpeg.split(',')[1];
      }
      window.layer = async ({kind,uri}) => render(kind,uri ? await load(uri) : null);
    }, {data,report});
    async function save(kind,uri) {
      const encoded = await tab.eval(args=>window.layer(args),{kind,uri});
      writeFileSync(path(kind),Buffer.from(encoded,'base64'));
    }
    await save('grid');
    await save('issues');
    if(refImage){
      const type = {'.png':'png','.jpeg':'jpeg','.jpg':'jpeg','.webp':'webp','.avif':'avif'}[extname(refImage).toLowerCase()];
      if(!type)throw Error('Grid reference must be a local raster screenshot');
      await save('compare','data:image/'+type+';base64,'+readFileSync(refImage).toString('base64'));
    }
  } finally { await tab.close(); }
}
