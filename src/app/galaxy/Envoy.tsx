// A radio portrait assembled on a 96 by 80 pixel grid.
export function Envoy() {
  return (
    <svg aria-label="Orri navigator with luminous eyes and a fan of violet fins" role="img"
      viewBox="0 0 96 80" shapeRendering="crispEdges" height="100%">
      <title>Orri navigator</title>
      {[false,true].map(mirror => (
        <g key={String(mirror)} transform={mirror ? "translate(96 0) scale(-1 1)" : undefined}>
          <path fill="#272355" d="M48 7H36v4H22v-3H10V5H5v15h4v9h4v6H8v6h6v6h9v5h7v7h5v5H25v3H13v5H7v8h41z"/>
          <path fill="#975ccb" d="M48 8H34v5H20v-2H9v-2H6v8h4v7h4v6h5v5h7v3h-9v-2h-6v4h5v4h8v4h7v-6h17z"/>
          <path fill="#e0a2ff" d="M48 8H35v2h-6v3H18v-2H8V8H6v6h7v2h9v3h7v3h5v-5h5v-4h9z"/>
          <path fill="#473888" d="M14 18h7v3h7v4h4v4h-6v-3h-6v-4h-6zm6 11h5v2h6v4h-6v-3h-5z"/>
          <path fill="#7663bc" d="M48 11H37v4h-5v5h-4v7h-3v10h4v9h4v7h5v5h5v3h5z"/>
          <path fill="#b990eb" d="M48 11H38v4h-5v5h-4v6h5v-3h7v-4h7z"/>
          <path fill="#493e93" d="M48 21h-4v6h-6v4h-8v6h-2v3h5v6h4v5h5v5h6z"/>
          <path fill="#9582de" d="M48 25h-3v6h-3v6h-2v5h3v4h2v4h3z"/>
          <path fill="#100f30" d="M26 28h6v2h5v3h4v3h2v6h-9v-3h-4v-4h-4z"/>
          <path fill="#62ffdb" d="M29 31h4v2h4v2h3v4h-5v-2h-3v-3h-3z"/>
          <path fill="#f6ffea" d="M33 33h3v2h-3zM20 17h2v2h-2zm19 5h2v2h-2zm4-5h2v2h-2z"/>
          <path fill="#30245f" d="M46 11h2v15h-2zm-6 31h2v3h-2zm-4 0h2v2h-2zm5 9h7v2h-5v-1h-2z"/>
          <path fill="#84ffdd" d="M47 17h1v6h-1zm-9 28h2v2h-2zm-6-2h2v2h-2zm9 5h2v1h-2z"/>
          <path fill="#131d3a" d="M48 65h-5v-4h-7v-3h-6v5H20v4h-8v6H8v7h40z"/>
          <path fill="#395987" d="M48 68h-7v-3h-6v-4h-4v-3h-4v6h-7v3h-6v4h-4v5h12v-4h5v-3h6v5h7v3h8z"/>
          <path fill="#87bfd2" d="M48 67h-7v-4h-6v-4h-5v-3h-4v4h5v3h4v4h6v3h7z"/>
          <path fill="#58dfd0" d="M12 71h6v-3h5v-2h4v3h-5v2h-5v3h-5zm33 2h3v5h-3z"/>
        </g>
      ))}
    </svg>
  );
}
