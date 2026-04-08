declare module 'vitepress-plugin-nprogress' {
  import type { EnhanceAppContext } from 'vitepress';
  const vitepressNprogress: (ctx: EnhanceAppContext) => void;
  export default vitepressNprogress;
}

declare module '*.css';
declare module 'virtual:group-icons.css';
