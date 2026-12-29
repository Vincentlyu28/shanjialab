'use client';
import { useEffect, useRef } from 'react';
import css from './pangolin.module.css';

// The glasses, muzzle and pupils sit at different depths so that the face turns with the gaze.
export function Pangolin({ privateMode }: { privateMode: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const refresh = useRef<() => void>(() => {});
  useEffect(() => {
    const root = svg.current!;
    const layer = (key: string) => root.querySelector<SVGGElement>('[data-part="' + key + '"]')!;
    const head = layer('head'),
      face = layer('face'),
      muzzle = layer('muzzle'),
      nose = layer('nose');
    const pupils = root.querySelectorAll<SVGGElement>('[data-gaze]');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let x = 0,
      y = 0,
      tx = 0,
      ty = 0,
      frame = 0,
      previous = 0;
    function draw(now: number) {
      frame = 0;
      const ease = motion.matches ? 1 : 1 - Math.exp(-Math.min(60, now - previous) / 88);
      previous = now;
      x += (tx - x) * ease;
      y += (ty - y) * ease;
      const turn = (
        node: SVGGElement,
        cx: number,
        cy: number,
        dx: number,
        dy: number,
        sx: number,
        sy: number,
        angle = 0,
      ) => {
        node.setAttribute(
          'transform',
          `translate(${cx + dx * x} ${cy + dy * y}) rotate(${angle}) scale(${1 - sx * x * x} ${1 - sy * y * y}) translate(${-cx} ${-cy})`,
        );
      };
      turn(head, 278, 261, 9, 6, 0.025, 0.035, 4 * x + 5 * x * y);
      turn(face, 278, 192, 32, 21, 0.112, 0.057);
      turn(muzzle, 278, 224, 16, 10, 0.05, 0.045);
      turn(nose, 278, 222, 10, 6, 0.05, 0);
      pupils.forEach((p) => p.setAttribute('transform', `translate(${12 * x} ${9 * y})`));
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.001) frame = requestAnimationFrame(draw);
    }
    let targetX = 0,
      targetY = 0;
    refresh.current = () => {
      const closed = root.dataset.private === 'true';
      tx = motion.matches ? 0 : closed ? -0.55 : targetX;
      ty = motion.matches ? 0 : closed ? 0.48 : targetY;
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const aim = (a = 0, b = 0) => {
      targetX = a;
      targetY = b;
      refresh.current();
    };
    const rest = () => aim();
    const follow = (e: PointerEvent) => {
      if (motion.matches || !e.isPrimary) return;
      const rect = root.getBoundingClientRect();
      const size = Math.max(rect.width, 120);
      aim(
        Math.tanh((e.clientX - rect.left - 0.535 * rect.width) / (size * 0.46)),
        Math.tanh((e.clientY - rect.top - 0.41 * rect.height) / (size * 0.42)),
      );
    };
    window.addEventListener('pointermove', follow, { passive: true });
    window.addEventListener('pointerdown', follow, { passive: true });
    window.addEventListener('blur', rest);
    document.documentElement.addEventListener('pointerleave', rest);
    motion.addEventListener('change', rest);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', follow);
      window.removeEventListener('pointerdown', follow);
      window.removeEventListener('blur', rest);
      document.documentElement.removeEventListener('pointerleave', rest);
      motion.removeEventListener('change', rest);
    };
  }, []);
  useEffect(() => refresh.current(), [privateMode]);
  return (
    <svg
      ref={svg}
      className={css.pet}
      data-private={privateMode}
      viewBox="0 0 520 470"
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <linearGradient id="pj-scale" x2=".32" y2="1">
          <stop stopColor="#bcefff" />
          <stop offset=".19" stopColor="#82cfff" />
          <stop offset=".6" stopColor="#4b99ff" />
          <stop offset="1" stopColor="#2863d4" />
        </linearGradient>
        <radialGradient id="pj-cap" cx=".35" cy=".1" r=".85">
          <stop stopColor="#ade5ff" />
          <stop offset=".5" stopColor="#5eafff" />
          <stop offset=".86" stopColor="#326bdd" />
          <stop offset="1" stopColor="#234ba8" />
        </radialGradient>
        <radialGradient id="pj-skin" cx=".46" cy=".38" r=".67">
          <stop stopColor="#fffdf4" />
          <stop offset=".67" stopColor="#ffedcd" />
          <stop offset=".93" stopColor="#f7c28e" />
          <stop offset="1" stopColor="#dfa06c" />
        </radialGradient>
        <radialGradient id="pj-blush">
          <stop stopColor="#ff9583" />
          <stop offset="1" stopColor="#ff9573" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pj-eye" x2=".1" y2="1">
          <stop stopColor="#0b1731" />
          <stop offset=".62" stopColor="#162c50" />
          <stop offset="1" stopColor="#4875a7" />
        </linearGradient>
        <linearGradient id="pj-coat" x2=".46" y2="1">
          <stop stopColor="#d4e8ff" />
          <stop offset=".42" stopColor="#fff" />
          <stop offset=".73" stopColor="#f2f9ff" />
          <stop offset="1" stopColor="#b4cff4" />
        </linearGradient>
        <linearGradient id="pj-lens" x2=".42" y2="1">
          <stop stopColor="#d0f0ff" stopOpacity=".8" />
          <stop offset=".6" stopColor="#fff" stopOpacity=".23" />
          <stop offset="1" stopColor="#99cdff" stopOpacity=".2" />
        </linearGradient>
        <radialGradient id="pj-shadow">
          <stop stopColor="#1a416d" stopOpacity=".52" />
          <stop offset="1" stopColor="#255497" stopOpacity="0" />
        </radialGradient>
        <path id="pj-flash" d="M0 -13 Q1 -1 11 0 Q1 1 0 13 Q-1 1 -11 0 Q-1 -1 0 -13Z" />
        <path
          id="pj-plus"
          d="M-5 -14H5V-5H14V5H5V14H-5V5H-14V-5H-5Z"
          strokeWidth="5"
          stroke="currentColor"
          fill="currentColor"
        />
        <path
          id="pj-plate"
          d="M-33 -8 Q-27 -25 0 -26 Q27 -26 33 -8 Q26 12 4 23 Q0 25 -4 23 Q-26 12 -33 -8Z"
          fill="url(#pj-scale)"
          stroke="#275baf"
          strokeWidth="2.6"
        />
        <g id="pj-foot" stroke="#1c3b68" strokeWidth="4">
          <path
            d="M-32 14 C-42 -20 -19 -43 5 -37 C31 -31 42 16 23 28 C10 39 -24 36 -32 14Z"
            fill="url(#pj-skin)"
          />
          <g fill="#fff6e9" strokeWidth="2.6">
            <path d="M-26 -20Q-25 -45 -13 -29L-13 -22Z" />
            <path d="M-9 -28Q-2 -52 6 -28Z" />
            <path d="M10 -24Q22 -41 23 -17Z" />
          </g>
          <path
            d="M-18 10Q-13 -9 0 -8T20 10Q21 23 4 22T-18 10"
            fill="#ffa49a"
            stroke="#ee897b"
            strokeWidth="2"
          />
          <g fill="#fa9d8c" stroke="none">
            <circle cx="-20" cy="-8" r="5" />
            <circle cx="-5" cy="-16" r="5.5" />
            <circle cx="12" cy="-12" r="5" />
          </g>
        </g>
      </defs>
      <g className={css.glints}>
        <use href="#pj-plus" transform="translate(95 153) rotate(-13) scale(.8)" color="#72c9eb" />
        <use href="#pj-plus" transform="translate(440 289) rotate(13) scale(.56)" color="#77d8c6" />
        <use href="#pj-flash" transform="translate(447 114) scale(1.38)" fill="#ffbd4a" />
        <use href="#pj-flash" transform="translate(466 134) scale(.58)" fill="#ffcb64" />
        <use href="#pj-flash" transform="translate(130 253) scale(.88)" fill="#ffbd4a" />
        <circle cx="416" cy="65" r="4.6" fill="#8dbaff" />
        <circle cx="153" cy="87" r="4" fill="#80cafa" />
      </g>
      <ellipse cx="253" cy="427" rx="223" ry="28" fill="url(#pj-shadow)" />
      <ellipse cx="274" cy="424" rx="148" ry="12" fill="#163863" opacity=".14" />
      <g stroke="#1b3967" strokeWidth="4.5">
        {/* Swept, overlapping tail scales */}
        <g className={css.tail}>
          <path
            d="M237 417C130 442 43 397 48 302 Q49 288 60 299Q77 315 97 321L101 331Q118 330 134 336L142 347Q163 338 187 349L226 358Z"
            fill="url(#pj-scale)"
          />
          <path d="M53 305Q73 345 154 361L175 355" stroke="#d4f7ff" strokeWidth="5" opacity=".65" />
          <path
            d="M99 327Q81 341 75 373Q80 387 103 397Q101 370 140 345Q122 337 99 327ZM141 346Q113 386 126 409Q161 424 187 417Q178 375 195 358Z"
            fill="url(#pj-scale)"
            strokeWidth="3"
          />
          <path d="M49 308Q53 366 102 394Q141 417 198 409" stroke="#164490" opacity=".45" strokeWidth="7" />
        </g>
        <path
          d="M156 366Q128 334 158 305L148 304Q148 273 176 258L168 246Q187 224 218 228H343Q395 254 388 282L380 290Q408 309 397 338L386 340Q395 385 356 405H205Z"
          fill="url(#pj-cap)"
        />
        <path d="M155 304Q176 304 187 317M381 290L361 310M386 340L369 356" stroke="#2a5596" strokeWidth="3" />
        {/* White coat, scrubs and stethoscope */}
        <path
          fill="url(#pj-coat)"
          d="M194 394Q169 341 195 292Q214 257 275 256Q360 254 368 326Q380 389 351 416Q281 437 203 414Z"
        />
        <path d="M241 278L279 375L316 278" fill="#48c9c6" stroke="#29778c" strokeWidth="3" />
        <path
          d="M219 285L229 321L247 322L237 335L279 377L254 284M334 285L324 321L306 322L317 335L279 377L302 284"
          fill="#fff"
          stroke="#6895bf"
          strokeWidth="3"
        />
        <path d="M279 377V421" stroke="#8caccf" strokeWidth="3" />
        <circle cx="292" cy="393" r="4" fill="#6c9bcb" stroke="none" />
        <path
          d="M222 287Q203 309 212 332C219 354 251 353 254 323L250 303M328 289Q356 317 326 353"
          strokeWidth="7"
        />
        <path d="M212 332C218 356 249 352 254 324" stroke="#81a4c5" strokeWidth="6" />
        <circle cx="324" cy="355" r="14" fill="#a6c6e0" strokeWidth="3.5" />
        <circle cx="324" cy="355" r="8" fill="#f8feff" stroke="none" />
        {[false, true].map((mirror) => (
          <g key={String(mirror)} transform={mirror ? 'translate(556 0) scale(-1 1)' : undefined}>
            <path d="M197 302Q169 323 176 362Q179 381 221 390L244 364Q217 350 217 325" fill="url(#pj-coat)" />
            <path d="M212 353Q225 355 229 372" stroke="#98bade" strokeWidth="3" />
            <path
              d="M215 372Q237 351 258 379Q270 398 253 405Q236 412 216 393Q208 382 215 372Z"
              fill="url(#pj-skin)"
              strokeWidth="3.5"
            />
            <path d="M236 392L242 407M246 388L254 401M254 384L262 392" stroke="#ac704e" strokeWidth="3" />
            <use href="#pj-foot" transform="translate(190 395) rotate(-22)" />
          </g>
        ))}
      </g>
      <g className={css.breathe}>
        <g data-part="head" stroke="#1b3967" strokeWidth="4.6">
          <path
            fill="url(#pj-cap)"
            d="M151 232Q130 218 134 189L125 190Q122 164 142 145L132 143Q135 118 161 104L153 98Q165 72 197 69L191 60Q215 41 245 47Q253 32 279 37Q301 31 314 47Q344 41 365 62L359 69Q391 76 402 102L394 106Q419 123 421 145L413 146Q434 170 430 192L421 190Q432 218 404 240Q389 286 282 299Q178 299 151 232Z"
          />
          <path d="M148 161Q150 74 260 54Q337 39 385 104" stroke="#a9deff" strokeWidth="7" opacity=".65" />
          <g data-part="face">
            <path
              d="M159 188C126 155 112 220 161 223M397 188C430 155 444 220 395 223"
              fill="url(#pj-skin)"
              strokeWidth="4"
            />
            <path d="M141 195L154 204M415 195L401 204" stroke="#db925f" strokeWidth="5" />
            <path
              fill="url(#pj-skin)"
              d="M154 200C153 145 194 81 278 81C362 81 403 145 402 200Q412 268 331 286Q277 306 225 286Q144 268 154 200Z"
            />
            <path
              fill="url(#pj-cap)"
              d="M151 182Q148 73 275 60Q401 64 405 184Q384 157 369 123Q356 140 339 142Q328 126 316 111Q294 128 278 139Q254 132 239 110Q219 139 210 143Q185 133 185 123Q171 164 151 182Z"
              strokeWidth="3.2"
            />
            {[
              [183, 113, -28, 0.74],
              [373, 113, 28, 0.74],
              [217, 102, -16, 1],
              [339, 102, 16, 1],
              [278, 103, 0, 1.24],
              [247, 74, -12, 1],
              [309, 74, 12, 1],
              [278, 57, 0, 0.85],
            ].map(([cx, cy, a, z]) => (
              <use
                key={cx + '-' + cy}
                href="#pj-plate"
                transform={`translate(${cx} ${cy}) rotate(${a}) scale(${z})`}
              />
            ))}
            <path
              d="M195 93Q205 83 216 83M231 63L242 59M261 52Q268 44 280 45"
              stroke="#def8ff"
              strokeWidth="5"
              opacity=".8"
            />
            <path d="M160 190L172 190M384 190L398 190M263 191Q278 179 293 191" strokeWidth="8" />
            {[-1, 1].map((side) => (
              <g key={side} transform={`translate(${278 + side * 61} 193)`}>
                <ellipse cx={side * 21} cy="46" rx="34" ry="17" fill="url(#pj-blush)" stroke="none" />
                <path d="M-10 -54 Q0 -60 10 -55" stroke="#735044" strokeWidth="5.5" />
                <circle r="47" fill="url(#pj-lens)" stroke="#182e53" strokeWidth="7.5" />
                <circle r="42" stroke="white" strokeWidth="2" opacity=".76" />
                <g className={css.openEye}>
                  <g data-gaze="" stroke="none">
                    <ellipse cy="1" rx="21.5" ry="26" fill="url(#pj-eye)" />
                    <ellipse cy="-2" rx="16.5" ry="20" fill="#101d34" />
                    <path d="M-13 16Q-2 25 11 17" stroke="#88ccfe" strokeWidth="2.8" />
                    <circle cx="-7" cy="-10" r="7.4" fill="white" />
                    <circle cx="9" cy="1" r="3.3" fill="white" />
                  </g>
                </g>
                <path className={css.shutEye} d="M-18 4 Q0 20 18 4" strokeWidth="6" />
                <path d="M-34 -14Q-30 -25 -19 -31" stroke="white" strokeWidth="6" />
                <path d="M35 12L31 21" stroke="white" strokeWidth="3" />
              </g>
            ))}
            <g data-part="muzzle">
              <path
                d="M-35 0Q-24 -25 0 -25Q24 -25 35 0Q37 32 0 40Q-37 32 -35 0"
                transform="translate(278 228)"
                fill="url(#pj-skin)"
                stroke="none"
              />
              <path
                d="M259 244Q279 266 297 244Q280 282 259 244"
                fill="#ff8c89"
                stroke="#703f3b"
                strokeWidth="3"
              />
              <g data-part="nose">
                <path
                  d="M259 221C258 207 297 207 297 221Q296 233 278 236Q260 233 259 221"
                  fill="url(#pj-eye)"
                  strokeWidth="3"
                />
                <path d="M267 218Q271 215 277 215" stroke="white" opacity=".85" strokeWidth="3.6" />
              </g>
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
