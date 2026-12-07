import type { GarmentSelections, OptionId } from '../catalog/catalog';
import { fmt } from '../content/copy';
import { OPTION_SKETCHES } from '../sketches/registry';
import { Sketch } from '../sketches/Sketch';
import { useStore } from '../state/store';
import { useOptionPhotos } from '../photos/optionPhotos';
import { CameraIcon, CheckIcon, ExpandIcon } from './icons';

interface Props {
  option: OptionId;
  selected: boolean;
  /** Visible reason this option cannot be chosen right now (null when available). */
  unavailableReason: string | null;
  onSelect: () => void;
  onZoom: () => void;
  /** A text-only card: the option has no drawing, so no drawing area and no enlarge button. */
  plain?: boolean;
  /** The choices made so far on the piece, for drawings that follow another choice. */
  chosen?: GarmentSelections;
}

export function OptionCard({ option, selected, unavailableReason, onSelect, onZoom, plain: plainProp = false, chosen }: Props) {
  const { t } = useStore();
  // an option with no picture (like "no chest pocket") is a text card
  const plain = plainProp || !OPTION_SKETCHES[option];
  const copy = t.options[option];
  const disabled = unavailableReason !== null;
  // real photos linked to this choice in the website's Media Library (shown when the drawing is enlarged)
  const hasPhotos = useOptionPhotos(option).length > 0;

  return (
    <div className={`option-wrap${selected ? ' is-selected' : ''}${disabled ? ' is-disabled' : ''}`}>
      <button
        type="button"
        className={`option${plain ? ' is-plain' : ''}`}
        aria-pressed={selected}
        aria-disabled={disabled || undefined}
        data-option={option}
        onClick={() => {
          if (!disabled) onSelect();
        }}
      >
        {plain ? null : (
          <span className="option-sketch">
            <Sketch option={option} chosen={chosen} />
            {hasPhotos ? (
              <span className="photo-badge" data-has-photos>
                <CameraIcon size={14} />
                {t.configure.hasPhotos}
              </span>
            ) : null}
          </span>
        )}
        <span className="option-body">
          <span className="option-label">{copy.label}</span>
          {copy.term ? <span className="option-term">{copy.term}</span> : null}
          {copy.desc ? <span className="option-desc">{copy.desc}</span> : null}
          {unavailableReason ? <span className="option-reason">{unavailableReason}</span> : null}
        </span>
        {selected ? (
          <span className="option-badge">
            <CheckIcon size={18} />
            {t.configure.selected}
          </span>
        ) : null}
      </button>
      {plain ? null : (
        <button
          type="button"
          className="zoom-btn"
          onClick={onZoom}
          aria-label={fmt(t.configure.enlarge, { label: copy.label })}
        >
          <ExpandIcon size={20} />
        </button>
      )}
    </div>
  );
}
