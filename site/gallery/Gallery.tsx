import { useEffect } from 'react';
import './gallery.css';
import Grid from './Grid';
import Detail from './Detail';
import TryOut from './TryOut';

export default function Gallery() {
  const params = new URLSearchParams(location.search);
  const view = params.get('view');
  const tryName = params.get('try');

  useEffect(() => {
    document.body.classList.add('gallery-body');
    return () => document.body.classList.remove('gallery-body');
  }, []);

  if (tryName) return <div className="gallery"><TryOut name={tryName} /></div>;
  return <div className="gallery">{view ? <Detail name={view} /> : <Grid />}</div>;
}
