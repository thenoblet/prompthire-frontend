type Props = {
  segments: string[];
  current: string;
  stamp: string;
};

export default function Crumb({ segments, current, stamp }: Props) {
  return (
    <div className="crumb">
      {segments.map((seg, i) => (
        <span key={`${seg}-${i}`} className="seg">
          {i > 0 && <span className="sep">/</span>}
          <span>{seg}</span>
        </span>
      ))}
      {segments.length > 0 && <span className="sep">/</span>}
      <span className="cur">{current}</span>
      <span className="stamp">{stamp}</span>
    </div>
  );
}
