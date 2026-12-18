import React from 'react';
import {Composition} from 'remotion';
import {SampleA, SampleB, SampleC} from './Samples';
import {V1, V2, V3, V4, V5} from './V2';
import {Final, FINAL_FRAMES} from './Final';
const common = {durationInFrames: 390, fps: 30, width: 1080, height: 1920};
export const Root: React.FC = () => (<>
  <Composition id="Final" component={Final} durationInFrames={FINAL_FRAMES} fps={30} width={1080} height={1920} defaultProps={{variant: 'audit'}} />
  <Composition id="B-NAT" component={Final} durationInFrames={FINAL_FRAMES} fps={30} width={1080} height={1920} defaultProps={{variant: 'simple', faceSrc: 'face_NAT.mp4'}} />
  <Composition id="B-WARM" component={Final} durationInFrames={FINAL_FRAMES} fps={30} width={1080} height={1920} defaultProps={{variant: 'simple', faceSrc: 'face_WARM.mp4'}} />
  <Composition id="B-CLEAN" component={Final} durationInFrames={FINAL_FRAMES} fps={30} width={1080} height={1920} defaultProps={{variant: 'simple', faceSrc: 'face_CLEAN.mp4'}} />
  <Composition id="FinalSimple" component={Final} durationInFrames={FINAL_FRAMES} fps={30} width={1080} height={1920} defaultProps={{variant: 'simple'}} />
  <Composition id="V1-MondayEmail" component={V1} {...common} />
  <Composition id="V2-NightCards" component={V2} {...common} />
  <Composition id="V3-FloatingCards" component={V3} {...common} />
  <Composition id="V4-CashLine" component={V4} {...common} />
  <Composition id="V5-AuditPage" component={V5} {...common} />
  <Composition id="SampleA" component={SampleA} {...common} />
  <Composition id="SampleB" component={SampleB} {...common} />
  <Composition id="SampleC" component={SampleC} {...common} />
</>);
