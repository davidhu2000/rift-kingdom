'use strict';

// Every trajectory is a function of the presentation clock. A replay seek or
// a new battle can clear the ordinary effect list without leaving any debris.
const battleFX = (() => {
  const waves = new Map();
  const phases = ['flash', 'fireball', 'embercloud', 'soot'];

  function wave(ctx, radius, tint, opacity) {
    if (radius < 2 || opacity < .01) return;
    if (!waves.has(tint)) {
      const texture = surface(256, 256);
      const c = texture.getContext('2d');
      const glow = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      glow.addColorStop(0, tint + '00');
      glow.addColorStop(.68, tint + '00');
      glow.addColorStop(.86, tint + '31');
      glow.addColorStop(.91, tint + '77');
      glow.addColorStop(.924, '#fffcead4');
      glow.addColorStop(.94, tint + '42');
      glow.addColorStop(1, tint + '00');
      c.fillStyle = glow;
      c.fillRect(0, 0, 256, 256);
      waves.set(tint, texture);
    }
    ctx.save();
    ctx.globalAlpha *= opacity;
    ctx.drawImage(waves.get(tint), -radius, -radius*.63, 2*radius, radius*1.26);
    ctx.restore();
  }

  function bloom(ctx, x, y, radius, time) {
    if (time < 0 || time >= 1) return;
    const step = Math.min(3, time*4.1);
    const i = Math.floor(step);
    const width = radius*(.73+flareOut(time)*.93);
    const height = y-radius*(.13+time*.54);
    const alpha = Math.min(1, (1-time)*2.4);
    stamp(ctx, phases[i], x, height, width, width, alpha);
    if (i < 3) stamp(ctx, phases[i+1], x, height, width, width, (step-i)*alpha);
    const heat = (1-time)**2;
    light(ctx, x, height, radius*.93, '#ff5818', heat*.9);
    if (time < .3) light(ctx, x, height, radius*.69, '#fff5bf', (1-time/.3)**2);
  }

  // A fan of particles at different elevations. Compute the short trail from
  // the previous point on the same arc so it curves back down with the chip.
  function fragments(ctx, seed, t, radius, count, heat, spray = false) {
    if (!count || t >= 1) return;
    const angle = seed*2.1;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, (1-t)*2.6);
    ctx.lineCap = 'round';
    for (let i=0; i<count; i++) {
      const q = t*(1+((i*7)%11)*.08);
      if (q >= 1) continue;
      const a = angle+i*2.4;
      const stride = radius*(.47+((i*17)%23)*.046);
      const vx = Math.cos(a)*stride, vy = Math.sin(a)*stride*.58;
      const lift = radius*(.76+(i*11%17)*.135)*(spray ? 1.36 : 1);
      const x = vx*q, y = vy*q-lift*q*(1-q);
      const p = Math.max(0, q-.095*(1-q));
      const px = vx*p, py = vy*p-lift*p*(1-p);
      if (spray) {
        line(ctx, px, py, x, y, i%3 ? '#c2f6ff' : '#fcfffb', .7+1.95*(1-q));
        if (i%3===0) stamp(ctx, 'steam', x, y, radius*.16, radius*.29, .6*(1-q));
      } else if (i%4===0 && radius>37) {
        const d = Math.min(8, radius*.066)*(1-q*.36);
        const spin = a+t*11;
        const dx = d*Math.cos(spin), dy = d*Math.sin(spin);
        line(ctx, px, py, x, y, '#ff8f36', d*.56);
        line(ctx, x-dx, y-dy, x+dx, y+dy, '#241e22', d*.76);
        line(ctx, x-dx, y-dy, x, y, q<.36 ? '#ffca79' : '#a89982', d*.34);
      } else {
        line(ctx, px, py, x, y, i%2 ? '#fff1b7' : heat, .7+1.32*(1-q));
      }
    }
    ctx.restore();
  }

  function splash(ctx, x, y, size, t, seed, detail) {
    if (t < 0 || t >= 1) return;
    ctx.save();
    ctx.translate(x, y);
    const r = size*(.12+flareOut(t));
    wave(ctx, r*1.46, '#7ceeff', .91*(1-t));
    stamp(ctx, 'foam', 0, 0, r*2.07, r*1.18, (1-t)*.87);
    if (detail) {
      if (t>.19) wave(ctx, (t-.19)*size*1.51, '#98dffa', .76*(1-t));
      fragments(ctx, seed, t*1.14, size*.81, 19, '', true);
    }
    ctx.restore();
  }

  // Separate the two sides of a wing about its projected keel. Both retain
  // the final heading and travel forward while banking and losing altitude.
  function breakup(ctx, e, size, t, scale) {
    if (t >= 1) return;
    const wing = fixedWing(e);
    const rotor = typeof rotorcraft==='function' && rotorcraft(e);
    const home = wing ? .58 : .78;
    const heading = e.heading ?? (e.facing===1 ? home : Math.PI-home);
    const image = wing || rotor ? vehicleFrame(e, heading).tile : art[e.side]?.[e.type];
    if (!image) return;
    const w = size*(wing ? 1.28 : rotor ? e.type==='wisp' ? 1.31 : 1.22 : 1);
    const angle = Math.atan2(.7*Math.sin(heading), Math.cos(heading));
    const forward = size*.56*t, offset = size*.48*t;
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const z = (e.type==='wisp' ? 30 : 58)*(1-t*t)+11*t*(1-t);
    for (const sign of [-1,1]) {
      const x = forward*ca-sign*offset*sa, y = (forward*sa+sign*offset*ca)*.78;
      contact(ctx, x+6, y+5, w*.36, w*.17, .38);
      ctx.save();
      ctx.translate(x, y-z);
      ctx.rotate(angle+sign*t*t*1.7);
      ctx.beginPath();
      ctx.rect(-w, 0, 2*w, sign*w);
      ctx.clip();
      ctx.rotate(-angle);
      ctx.globalAlpha *= Math.min(1, (1-t)*4);
      ctx.drawImage(scaled(image, w*scale), -w/2, -w/2, w, w);
      ctx.restore();
      stamp(ctx, 'smoke', x-5*ca, y-z-t*10, w*.38, w*.32, .72);
      stamp(ctx, 'flames', x, y-z-4, w*.24, w*.3, .85);
    }
  }

  function sinking(ctx, e, t, scale) {
    if (t >= 1 || !e.type) return;
    const yaw = e.heading ?? (e.facing===1 ? .61 : Math.PI-.61);
    const w = e.size*1.25;
    const tile = vehicleFrame(e, yaw).tile;
    ctx.save();
    ctx.globalAlpha *= (1-t*t)*.92;
    ctx.beginPath();
    ctx.rect(-w, -w, 2*w, w*(1.34-t*.51));
    ctx.clip();
    ctx.translate(0, w*.26*t*t);
    ctx.rotate((Math.cos(yaw)<0 ? -1 : 1)*.57*t*t);
    ctx.drawImage(scaled(tile, w*scale), -w/2, -w/2, w, w);
    ctx.restore();
  }

  function surge(ctx, e, color, t, detail) {
    const r = e.radius || 195, k = 1-t;
    const edge = flareOut(t)*r;
    const w = r*(.75+1.6*flareOut(t));
    wave(ctx, edge*1.18, color, k);
    stamp(ctx, e.side ? 'starburst' : 'plasma', 0, -8, w, w, k*.85);
    light(ctx, 0, -8, r, color, .79*k);
    if (!settings.motion) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    line(ctx, 0, 0, 0, -2200, color+'43', r*.62*k*k);
    line(ctx, 0, 0, 0, -2200, '#fff7e6bc', r*.083*k*k);
    if (detail) {
      for (let i=0; i<8; i++) {
        const a = i*Math.PI/4 + e.seed + t*1.9;
        const x = Math.cos(a)*edge*.76, y = Math.sin(a)*edge*.49;
        const h = r*k*(.67+.37*Math.cos(a*3));
        line(ctx,x,y,x*.7,y-h,color+'9a',2.8*k);
        light(ctx,x,y,r*.16,color,k);
      }
    }
    ctx.restore();
  }

  function draw(ctx, view, e, primary) {
    const t = e.age/e.life, k = 1-t;
    const detail = settings.motion && settings.quality!=='low' && view.scale>.38 && view.effects.length<96;
    const bridge = e.size===170 && !e.type;
    const water = bridge || e.domain==='sea' || view.game.nav.terrain[indexAt(e.x,e.y)]===2;
    const height = e.air ? (e.type==='wisp' ? 23 : 54) : 0;
    ctx.translate(e.x, e.y);
    if (e.kind==='surge') {
      surge(ctx,e,primary,t,detail);
      return;
    }
    if (e.kind==='impact') {
      const r = e.splash ? e.splash*.62 : e.heavy ? 25 : 13;
      const w = r*(1+flareOut(t)*1.6);
      if (water && !e.air && (e.splash || e.heavy)) splash(ctx,0,0,r,t,e.seed,false);
      ctx.translate(0, -height-11);
      stamp(ctx,e.side ? 'starburst' : 'plasma',0,0,w,w,k**1.6*.88);
      light(ctx,0,0,r*1.38,primary,k*k);
      if (detail) fragments(ctx,e.seed,t,r*1.2,e.heavy ? 8 : 5,primary);
      return;
    }

    const r = clamp(e.size*.77, 28, 170);
    const building = types[e.type]?.building && e.type!=='wall';
    const major = building || e.size>=95;
    if (!detail) {
      if (water && !e.air) splash(ctx,0,0,r,t,e.seed,false);
      bloom(ctx,0,-height,r,t);
      return;
    }
    if (e.air) {
      const fall = e.age/.68;
      breakup(ctx,e,e.size,fall,view.scale*view.dpr);
      const landing = (e.age-.58)/.93;
      if (water) splash(ctx,0,0,r,landing,e.seed,true);
      else if (landing>0) {
        wave(ctx,r*flareOut(landing),'#ffc98c',1-landing);
        stamp(ctx,'dust',0,1,r*(1+landing),r*(.62+landing*.4),.67*(1-landing));
      }
      bloom(ctx,0,0,r*.61,landing);
    } else if (water) {
      if (e.domain==='sea') sinking(ctx,e,t*1.32,view.scale*view.dpr);
      splash(ctx,0,0,r*1.13,t,e.seed,true);
    } else {
      wave(ctx, r*(.18+1.34*flareOut(t*1.54)), '#ffbc6c', .72*(1-t*1.55));
      if (r>39 && t<.72) {
        const spread = r*(.3+flareOut(t));
        const puff = view.game.map==='frost' ? 'steam' : 'dust';
        for (let i=0; i<5; i++) {
          const a = e.seed+i*1.257;
          stamp(ctx,puff,spread*Math.cos(a),spread*.57*Math.sin(a),spread*.81,spread*.58,.52*(1-t/.72));
        }
      }
    }
    // Keep the center briefly luminous while staggered pockets vent around it.
    const first = t*(major || e.air ? 1.62 : 1.08);
    bloom(ctx,0,-height,r,first);
    if (major && !e.air) {
      for (let i=0; i<3; i++) {
        const a = e.seed+2.4*i;
        bloom(ctx,r*.53*Math.cos(a),r*.26*Math.sin(a)-r*.1,r*(.45+.1*i),(t-.105-.127*i)*1.64);
      }
    }
    ctx.translate(0,-height);
    fragments(ctx,e.seed,t*1.28,r,major ? 24 : e.size>47 ? 15 : 7,'#ff9935');
  }

  function wreck(ctx, mark, w, view) {
    const {age,x,y,size} = mark;
    if (size<48 || age<.13 || age>=11 || settings.quality==='low' || view.scale<.35) return;
    const phase = x*.071+y*.117;
    const heat = Math.max(0,1-age/6);
    const smoke = 1-age/11;
    if (heat) {
      const width = w*(.22+heat*.22);
      const flicker = settings.motion ? Math.sin(phase+age*15)*.12 : 0;
      light(ctx,x,y-6,width,'#fa4a0c',heat*.63);
      stamp(ctx,'flames',x,y-width*.27,width,width*(.74+flicker),heat*.85);
      if (size>94) stamp(ctx,'flames',x+Math.cos(phase)*w*.28,y-4,width*.56,width*(.48-flicker),heat*.78);
    }
    if (!settings.motion) return;
    const count = view.scars.length>64 || view.effects.length>60 ? 2 : 4;
    for (let i=0; i<count; i++) {
      const f = (age*.35+i/count+phase)%1;
      const drift = f*(21+Math.cos(phase+f*5)*8);
      stamp(ctx,'smoke',x+drift,y-f*w*.68-12,w*(.16+f*.36),w*(.15+f*.42),smoke*(1-f)*.63);
      if (heat && size>76) {
        const dx = Math.sin(phase+age*3+i*2)*w*.09;
        const py = y-f*w*.54;
        line(ctx,x+drift+dx,py,x+drift+dx-1,py+2.6, i%2 ? '#ff9e40' : '#ffdf6d',1.3*heat);
      }
    }
  }
  return {draw,wreck};
})();
