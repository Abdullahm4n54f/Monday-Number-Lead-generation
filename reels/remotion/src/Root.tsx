import React from 'react';
import {Composition} from 'remotion';
import {SampleA, SampleB, SampleC} from './Samples';
const common = {durationInFrames: 390, fps: 30, width: 1080, height: 1920};
export const Root: React.FC = () => (<>
  <Composition id="SampleA" component={SampleA} {...common} />
  <Composition id="SampleB" component={SampleB} {...common} />
  <Composition id="SampleC" component={SampleC} {...common} />
</>);
