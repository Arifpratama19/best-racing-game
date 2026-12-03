// HUD: lap, speed, position, times and the minimap (DOM + a small canvas).
import { kmh } from './physics.js';
import { LAPS } from './config.js';

export function fmtTime(t) {
  if (t === null || t === undefined || !isFinite(t)) return '--:--.---';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(3).padStart(6, '0')}`;
}

export function createHud(track) {
  const $ = (id) => document.getElementById(id);
  const mini = $('minimap');
  const mctx = mini.getContext('2d');
  const scaleX = mini.width / 1280, scaleY = mini.height / 720;
  return {
    update(state, player, cars, raceTime) {
      $('hud-lap').textContent = `LAP ${Math.min(player.lap, LAPS)}/${LAPS}`;
      $('hud-speed').textContent = String(kmh(player));
      $('hud-pos').textContent = `P${player.place}/4`;
      $('hud-time').textContent = fmtTime(raceTime - player.lapStart);
      $('hud-best').textContent = `BEST ${fmtTime(player.bestLap)}`;
      $('hud-msg').textContent = state.message || '';
      $('hud-msg').className = state.message ? 'show' : '';
      document.getElementById('hud').style.visibility = state.phase === 'title' ? 'hidden' : 'visible';
      // Minimap: track outline + a dot per car.
      mctx.clearRect(0, 0, mini.width, mini.height);
      mctx.fillStyle = 'rgba(10,30,40,0.55)';
      mctx.fillRect(0, 0, mini.width, mini.height);
      mctx.strokeStyle = '#ffffff'; mctx.lineWidth = 3; mctx.lineJoin = 'round';
      mctx.beginPath();
      mctx.moveTo(track[0].x * scaleX, track[0].y * scaleY);
      for (let i = 1; i < track.length; i++) mctx.lineTo(track[i].x * scaleX, track[i].y * scaleY);
      mctx.closePath(); mctx.stroke();
      // Finish dot.
      mctx.fillStyle = '#ffd23d';
      mctx.fillRect(track[0].x * scaleX - 3, track[0].y * scaleY - 3, 6, 6);
      for (const car of cars) {
        mctx.fillStyle = car.cfg.colour;
        mctx.beginPath();
        mctx.arc(car.x * scaleX, car.y * scaleY, car.cfg.isPlayer ? 5 : 4, 0, 7);
        mctx.fill();
        if (car.cfg.isPlayer) { mctx.strokeStyle = '#fff'; mctx.lineWidth = 1.5; mctx.stroke(); }
      }
    },
  };
}
