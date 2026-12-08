import { useEffect, useState } from 'react';
import { fetchVersion, type Version } from './edits';
import { isRepoName } from './data';
import SandboxFrame from './SandboxFrame';

const fullPage = (name: string) => `?c=${encodeURIComponent(name)}`;

function useViewport() {
  const read = () => ({ width: innerWidth, height: innerHeight });
  const [size, setSize] = useState(read);
  useEffect(() => {
    const onResize = () => setSize(read());
    addEventListener('resize', onResize);
    return () => removeEventListener('resize', onResize);
  }, []);
  return size;
}

// Full-window, interactive view of one component, opened from "Try it out"
export default function TryOut({ name }: { name: string }) {
  const [version, setVersion] = useState<Version | null>();
  const { width, height } = useViewport();

  useEffect(() => {
    fetchVersion(name).then((v) => setVersion(v ?? null), () => setVersion(null));
  }, [name]);

  useEffect(() => {
    // Repo components without site edits already have their own full page
    if (version === null && isRepoName(name)) location.replace(fullPage(name));
  }, [version, name]);

  useEffect(() => {
    document.title = `Try ${name}`;
  }, [name]);

  if (!version) {
    return <p className="g-empty">{version === null && !isRepoName(name) ? `No component named “${name}”.` : 'Loading…'}</p>;
  }
  return (
    <div className="g-try">
      <SandboxFrame key={width} name={name} code={version} title={`${name} full preview`} width={width} height={height} maxScale={1} grow />
    </div>
  );
}
