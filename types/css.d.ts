import 'react';

// Allow CSS custom properties (e.g. `--x`) in inline style objects.
declare module 'react' {
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined;
  }
}
