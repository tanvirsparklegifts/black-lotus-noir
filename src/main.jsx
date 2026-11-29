import React from 'react';
import { createRoot } from 'react-dom/client';
import NoirStory from './NoirStory.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <NoirStory />
  </React.StrictMode>
);