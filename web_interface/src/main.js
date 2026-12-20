import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import '@fontsource/newsreader/400.css';
import '@fontsource/newsreader/500.css';
import '@fontsource/dm-mono/latin-400.css';
import '@fontsource/dm-mono/latin-500.css';
import { mount } from 'svelte';
import App from './App.svelte';
import Landing from './Landing.svelte';
import Portfolio from './Portfolio.svelte';
import './style.css';

const reservedPaths = new Set(['', 'login', 'register', 'forgot-password', 'reset-password', 'profile', 'api']);
const segments = window.location.pathname.split('/').filter(Boolean);
const firstPath = decodeURIComponent(segments[0] || '');
const isPortfolioRoute = firstPath === 'portfolio' && segments.length >= 2;
const RootComponent = window.location.pathname === '/' ? Landing : (isPortfolioRoute || (!reservedPaths.has(firstPath) && firstPath !== 'portfolio')) ? Portfolio : App;
const app = mount(RootComponent, { target: document.getElementById('app') });

export default app;
