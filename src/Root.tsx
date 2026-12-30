import React from 'react';
import { Composition } from 'remotion';
import { PowerCouple, copy } from './PowerCouple';

export const Root: React.FC = () => (
  <Composition
    id="PowerCouple"
    width={720}
    height={1280}
    fps={25}
    durationInFrames={65}
    component={PowerCouple}
    defaultProps={copy}
  />
);
