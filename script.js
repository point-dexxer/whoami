// Ambient arcade backdrop: Pac-Man-style maze in landscape, auto-playing Tetris in portrait.
const yearNode = document.getElementById("year");
if (yearNode) yearNode.textContent = new Date().getFullYear();

(() => {
  const canvas = document.getElementById("game-background");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let width = 0, height = 0, dpr = 1, last = 0, elapsed = 0;
  let portrait = window.matchMedia("(orientation: portrait)").matches;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    portrait = window.matchMedia("(orientation: portrait)").matches;
    if (portrait) resetTetris();
  }
  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", resize);

  // Original, decorative maze loop. The player moves continuously around the corridors.
  const route = [
    [0.16,0.25],[0.84,0.25],[0.84,0.75],[0.16,0.75],[0.16,0.25],
    [0.34,0.25],[0.34,0.49],[0.66,0.49],[0.66,0.25],
    [0.84,0.25],[0.84,0.75],[0.66,0.75],[0.66,0.60],[0.34,0.60],
    [0.34,0.75],[0.16,0.75]
  ];
  const ghosts = [
    {offset: 2.2, color: "#ff5476"},
    {offset: 5.4, color: "#45d8ff"},
    {offset: 8.1, color: "#ff9ad5"}
  ];
  function routePoint(distance) {
    const lengths = [];
    let total = 0;
    for (let i=0;i<route.length-1;i++) {
      const a=route[i], b=route[i+1];
      const len=Math.hypot((b[0]-a[0])*width,(b[1]-a[1])*height);
      lengths.push(len); total += len;
    }
    let d = ((distance % total) + total) % total;
    for (let i=0;i<lengths.length;i++) {
      if (d <= lengths[i]) {
        const t = lengths[i] ? d/lengths[i] : 0;
        return [route[i][0]+(route[i+1][0]-route[i][0])*t,
                route[i][1]+(route[i+1][1]-route[i][1])*t];
      }
      d -= lengths[i];
    }
    return route[0];
  }
  function drawPacman(dt) {
    ctx.fillStyle = "#070b18"; ctx.fillRect(0,0,width,height);
    const cell = Math.max(22, Math.min(38, width/32));
    const left = 0, top = 0, mazeW=width, mazeH=height;
    // Ambient checker and maze corridors
    ctx.fillStyle = "rgba(8,17,43,.30)";
    for(let y=0;y<height;y+=cell*2) for(let x=0;x<width;x+=cell*2) ctx.fillRect(x,y,cell,cell);
    ctx.save();
    ctx.strokeStyle = "rgba(39,128,255,.72)";
    ctx.lineWidth = Math.max(3,cell*.13);
    // No viewport-edge frame or blue glow: the game should run cleanly to the edges.
    ctx.beginPath();
    ctx.moveTo(left+mazeW*.22,top); ctx.lineTo(left+mazeW*.22,top+mazeH*.34);
    ctx.lineTo(left+mazeW*.42,top+mazeH*.34); ctx.lineTo(left+mazeW*.42,top+mazeH*.67);
    ctx.lineTo(left+mazeW*.62,top+mazeH*.67); ctx.lineTo(left+mazeW*.62,top+mazeH*.34);
    ctx.lineTo(left+mazeW*.82,top+mazeH*.34); ctx.lineTo(left+mazeW*.82,top+mazeH);
    ctx.stroke();
    ctx.restore();
    // Pellets
    ctx.fillStyle = "#ffe7a3";
    for(let x=left+cell*.55;x<left+mazeW-cell*.3;x+=cell*.72) {
      for(let y=top+cell*.5;y<top+mazeH-cell*.3;y+=cell*.72) {
        const blocked = (x>left+mazeW*.19&&x<left+mazeW*.24&&y>top+mazeH*.1&&y<top+mazeH*.35);
        if(!blocked) { ctx.beginPath(); ctx.arc(x,y,Math.max(1.5,cell*.055),0,Math.PI*2); ctx.fill(); }
      }
    }
    const speed = reducedMotion ? 18 : 48;
    const p = routePoint(elapsed*speed);
    const px=p[0]*width, py=p[1]*height;
    const r=Math.max(10,cell*.34);
    const mouth=(Math.sin(elapsed*9)+1)*.22;
    ctx.save(); ctx.shadowColor="#ffe34a"; ctx.shadowBlur=18; ctx.fillStyle="#ffdf32";
    ctx.beginPath(); ctx.moveTo(px,py); ctx.arc(px,py,r,mouth,Math.PI*2-mouth); ctx.closePath(); ctx.fill(); ctx.restore();
    ghosts.forEach(g=>{
      const gp=routePoint(elapsed*speed*.78+g.offset*cell*8);
      const gx=gp[0]*width, gy=gp[1]*height;
      ctx.save(); ctx.shadowColor=g.color; ctx.shadowBlur=12; ctx.fillStyle=g.color;
      ctx.beginPath(); ctx.arc(gx,gy,r*.88,Math.PI,0); ctx.lineTo(gx+r*.88,gy+r*.75);
      ctx.lineTo(gx+r*.42,gy+r*.52); ctx.lineTo(gx,gy+r*.75); ctx.lineTo(gx-r*.42,gy+r*.52); ctx.lineTo(gx-r*.88,gy+r*.75); ctx.closePath(); ctx.fill();
      ctx.fillStyle="#fff"; ctx.beginPath(); ctx.arc(gx-r*.28,gy-r*.05,r*.19,0,Math.PI*2); ctx.arc(gx+r*.28,gy-r*.05,r*.19,0,Math.PI*2); ctx.fill();
      ctx.fillStyle="#16234a"; ctx.beginPath(); ctx.arc(gx-r*.23,gy-r*.03,r*.08,0,Math.PI*2); ctx.arc(gx+r*.33,gy-r*.03,r*.08,0,Math.PI*2); ctx.fill();
      ctx.restore();
    });
    ctx.fillStyle="rgba(120,170,255,.72)"; ctx.font="10px monospace";
    ctx.fillText("ARCADE MODE // PAC-MAZE",left,Math.max(18,top-12));
  }

  // Tetris auto-player: deterministic random-like piece stream with simple valid placement.
  const COLS=10, ROWS=20;
  const shapes=[
    [[1,1,1,1]],
    [[1,1],[1,1]],
    [[0,1,0],[1,1,1]],
    [[1,0,0],[1,1,1]],
    [[0,0,1],[1,1,1]],
    [[1,1,0],[0,1,1]],
    [[0,1,1],[1,1,0]]
  ];
  const blockColors=["#35b8ff","#ffdf32","#b16cff","#ff9b45","#4fe0b0","#ff5476","#62a0ff"];
  let board=[], piece=null, dropTimer=0, pieceCounter=0, fallInterval=0.55, tetrisLast=0;
  function resetTetris() {
    board=Array.from({length:ROWS},()=>Array(COLS).fill(null));
    piece=null; dropTimer=0; pieceCounter=0; tetrisLast=0;
    spawnPiece();
  }
  function rotate(matrix) { return matrix[0].map((_,i)=>matrix.map(row=>row[i]).reverse()); }
  function collides(m,x,y) {
    for(let r=0;r<m.length;r++) for(let c=0;c<m[r].length;c++) if(m[r][c]) {
      const bx=x+c, by=y+r;
      if(bx<0||bx>=COLS||by>=ROWS||(by>=0&&board[by][bx])) return true;
    }
    return false;
  }
  function spawnPiece() {
    const idx=(pieceCounter*5+Math.floor(pieceCounter/3))%shapes.length;
    const matrix=shapes[idx].map(row=>row.slice());
    piece={matrix,x:Math.floor((COLS-matrix[0].length)/2),y:-1,color:blockColors[idx]};
    pieceCounter++;
    if(collides(piece.matrix,piece.x,piece.y)) { board=Array.from({length:ROWS},()=>Array(COLS).fill(null)); }
  }
  function lockPiece() {
    piece.matrix.forEach((row,r)=>row.forEach((v,c)=>{if(v&&piece.y+r>=0) board[piece.y+r][piece.x+c]=piece.color;}));
    board=board.filter(row=>row.some(v=>!v));
    while(board.length<ROWS) board.unshift(Array(COLS).fill(null));
    spawnPiece();
  }
  function stepTetris(dt) {
    if(!piece) spawnPiece();
    tetrisLast+=dt; dropTimer+=dt;
    // Small automatic lateral shifts and occasional rotations make the background feel alive.
    if(tetrisLast>1.15) {
      tetrisLast=0;
      if(pieceCounter%3===0) {
        const turned=rotate(piece.matrix);
        if(!collides(turned,piece.x,piece.y)) piece.matrix=turned;
      }
      const dir=(pieceCounter%2===0)?1:-1;
      if(!collides(piece.matrix,piece.x+dir,piece.y)) piece.x+=dir;
    }
    if(dropTimer>fallInterval) {
      dropTimer=0;
      if(!collides(piece.matrix,piece.x,piece.y+1)) piece.y++;
      else lockPiece();
    }
  }
  function drawTetris(dt) {
    ctx.fillStyle="#080b19"; ctx.fillRect(0,0,width,height);
    // faint arcade grid
    ctx.strokeStyle="rgba(180,205,255,.22)"; ctx.lineWidth=1.25;
    const grid=Math.max(24,Math.min(44,width/12));
    for(let x=0;x<width;x+=grid){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,height);ctx.stroke();}
    for(let y=0;y<height;y+=grid){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(width,y);ctx.stroke();}
    const unit=Math.min((width*.72)/COLS,(height*.82)/ROWS,44);
    const bw=COLS*unit,bh=ROWS*unit;
    const ox=(width-bw)/2, oy=(height-bh)/2;
    ctx.fillStyle="rgba(5,10,25,.70)"; ctx.fillRect(ox-9,oy-9,bw+18,bh+18);
    ctx.strokeStyle="rgba(40,168,255,.75)"; ctx.lineWidth=2; ctx.strokeRect(ox-9,oy-9,bw+18,bh+18);
    stepTetris(dt);
    function block(x,y,color,ghost=false) {
      const px=ox+x*unit,py=oy+y*unit;
      ctx.fillStyle=ghost?"rgba(45,120,210,.18)":color;
      ctx.fillRect(px+1,py+1,unit-2,unit-2);
      if(!ghost){ctx.fillStyle="rgba(255,255,255,.20)";ctx.fillRect(px+2,py+2,unit-4,Math.max(2,unit*.12));}
      ctx.strokeStyle=ghost?"rgba(80,160,255,.20)":"rgba(5,12,28,.55)";
      ctx.strokeRect(px+1,py+1,unit-2,unit-2);
    }
    for(let y=0;y<ROWS;y++) for(let x=0;x<COLS;x++) if(board[y][x]) block(x,y,board[y][x]);
    if(piece) piece.matrix.forEach((row,r)=>row.forEach((v,c)=>{if(v&&piece.y+r>=0)block(piece.x+c,piece.y+r,piece.color);}));
    ctx.fillStyle="rgba(126,181,255,.78)";ctx.font="10px monospace";ctx.textAlign="center";
    ctx.fillText("PORTRAIT ARCADE // TETRIS",width/2,Math.max(18,oy-23));
    ctx.textAlign="left";
  }

  function frame(timestamp) {
    const dt=Math.min((timestamp-last)/1000||0,0.05); last=timestamp;
    if(!reducedMotion) elapsed+=dt;
    if(portrait) drawTetris(dt); else drawPacman(dt);
    requestAnimationFrame(frame);
  }
  resize();
  resetTetris();
  requestAnimationFrame(frame);
})();

// Keep empty art slots clean until their corresponding files are added.
document.querySelectorAll(".art-face img").forEach((img) => {
  img.addEventListener("error", () => { img.style.display = "none"; });
});


// Theme switch: keep theme persistence and accessibility state in the main script file.
(() => {
      const root = document.documentElement;
      const toggle = document.querySelector(".appearance-switch");
      if (!toggle) return;

      const storageKey = "dexx-theme";
      const setTheme = (theme) => {
        const isDark = theme === "dark";
        root.dataset.theme = isDark ? "dark" : "light";
        toggle.setAttribute("role", "switch");
        toggle.setAttribute("aria-checked", String(isDark));
        toggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
      };

      let savedTheme = "light";
      try {
        savedTheme = localStorage.getItem(storageKey) || "light";
      } catch (_) {}
      setTheme(savedTheme === "dark" ? "dark" : "light");

      toggle.addEventListener("click", () => {
        const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
        setTheme(nextTheme);
        try {
          localStorage.setItem(storageKey, nextTheme);
        } catch (_) {}
      });
    })();
