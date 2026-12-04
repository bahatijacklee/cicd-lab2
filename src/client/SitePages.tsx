import { Link } from 'react-router-dom';

export function Missing() {
  return <main className="content-layout"><article className="doc-content"><div className="eyebrow">404</div><h1>Page not found</h1><p className="lead">That page does not exist. Return to the documentation to continue learning.</p><Link className="button primary" to="/">Back to documentation</Link></article></main>;
}
