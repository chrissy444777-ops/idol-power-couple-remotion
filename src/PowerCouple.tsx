import React, { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame } from 'remotion';
import '@fontsource/montserrat/700.css';
import { tick, hero, exposure } from './motion';
import { cyclorama, deck } from './set';
import { type Atlas, paint } from './paper';
import { makePrint } from './print';

export type Props = { first: string; second: string; third: string };
export const copy: Props = {
  first: 'Опиши момент,',
  second: 'когда ты понял(а),',
  third: 'что влюблен(а)',
};

function renderScene(c: CanvasRenderingContext2D, frame: number, atlas: Atlas) {
  const t = tick(frame);
  cyclorama(c, t);
  for (const s of deck(t)) paint(c, s, atlas, t);
  paint(
    c,
    {
      quad: hero(t),
      design: 'question',
      paper: 210,
      contrast: 1,
      bend: 10.7,
      depth: 0.04,
      blur: 0.43,
      shutter: exposure(t),
      rim: 82,
    },
    atlas,
    t,
  );
  // A card briefly crosses very close to the lens during the opening wipe.
  if (frame < 2) {
    const y = frame === 0 ? 594 : 275;
    paint(
      c,
      {
        quad: [-116, y - 980, 1084, y - 809, 749, y + 96, -186, y - 151],
        design: 'back',
        paper: 144,
        contrast: 0.62,
        blur: 27,
        shutter: 135,
        bend: 22,
      },
      atlas,
      t,
    );
  }
}

const fonts = '700 32px Montserrat';
let cached: { key: string; atlas: Atlas } | null = null;
function getAtlas(lines: string[]) {
  const key = JSON.stringify(lines);
  if (cached?.key === key) return cached.atlas;
  const atlas: Atlas = {
    question: makePrint('question', lines),
    note: makePrint('note', lines),
    blank: makePrint('blank', lines),
    back: makePrint('back', lines),
  };
  cached = { key, atlas };
  return atlas;
}

export const PowerCouple: React.FC<Props> = ({ first, second, third }) => {
  const frame = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const handle = delayRender('Typesetting the card');
    let current = true;
    const lines = [first, second, third];
    document.fonts
      .load(fonts, lines.join(' '))
      .then(() => {
        if (current && ref.current) {
          renderScene(ref.current.getContext('2d', { alpha: false })!, frame, getAtlas(lines));
          continueRender(handle);
        }
      })
      .catch(cancelRender);
    return () => {
      current = false;
      continueRender(handle);
    };
  }, [frame, first, second, third]);
  return (
    <AbsoluteFill>
      <canvas ref={ref} width={720} height={1280} />
    </AbsoluteFill>
  );
};
