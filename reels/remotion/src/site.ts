import '@fontsource/funnel-display/500.css';
import '@fontsource/funnel-display/600.css';
import '@fontsource/funnel-display/700.css';
import '@fontsource/funnel-display/800.css';
import '@fontsource/instrument-sans/500.css';
import '@fontsource/instrument-sans/600.css';
import '@fontsource/instrument-sans/700.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/700.css';
import {Easing} from 'remotion';
// mondaynumbers.com design tokens
export const S = {
  teal: '#0F4C5C', night2: '#0C4251', night3: '#0A3846', amber: '#C8751A', amberLit: '#E59A43',
  linen: '#F6F3EE', paper: '#FAF8F4', ink: '#14272C', ink2: '#3A4C51', ink3: '#5A6A6E',
  mist: '#D5E0E2', onNight2: '#C2D3D4', danger: '#A3341F', teal50: '#E4EEEF', line2: '#BCCBCE',
};
export const SF = {display: '"Funnel Display", sans-serif', ui: '"Instrument Sans", sans-serif', body: 'Inter, sans-serif'};
export const EASE = Easing.bezier(0.16, 1, 0.3, 1);
export const shadow = '0 2px 4px rgba(20,39,44,.06), 0 28px 60px -24px rgba(20,39,44,.45)';
export const shadowNight = '0 2px 6px rgba(5,25,31,.25), 0 36px 70px -30px rgba(5,25,31,.6)';
export const nightBg = `radial-gradient(120% 80% at 30% 10%, #135a6b 0%, ${S.teal} 40%, ${S.night3} 100%)`;
