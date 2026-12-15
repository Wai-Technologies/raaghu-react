import { emojiSkinToneColors } from '../../raaghu-react-themes/tokens/design-tokens';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type KeyboardEvent, type MouseEvent, type Ref, type SyntheticEvent } from "react";
import clsx from 'clsx';
import RdsBox, { type RdsBoxProps } from '../../raaghu-elements/rds-box/rds-box';
import RdsChip from '../../raaghu-elements/rds-chip/rds-chip';
import RdsIconButton from '../../raaghu-elements/rds-icon-button/rds-icon-button';
import RdsPopover from '../../raaghu-elements/rds-popover/rds-popover';
import RdsTextField from '../../raaghu-elements/rds-text-field/rds-text-field';
import RdsTypography from '../../raaghu-elements/rds-typography/rds-typography';

import "./rds-comp-emoji-generator.scss";
import { ensureEmojiData, getEmojiLabel, getEmojisByCategory, isEmojiDataReady, searchEmojis } from './rds-comp-emoji-data';
import { EmojiCategory, EmojiGeneratorType } from './rds-comp-emoji-data';
import { warnDeprecatedProp } from '../../raaghu-elements/shared/utils/deprecation';

const SKIN_TONE_OPTIONS = [
    { value: 0, color: emojiSkinToneColors.default, label: "Default" },
    { value: 1, color: emojiSkinToneColors.light, label: "Light" },
    { value: 2, color: emojiSkinToneColors.mediumLight, label: "Medium Light" },
    { value: 3, color: emojiSkinToneColors.medium, label: "Medium" },
    { value: 4, color: emojiSkinToneColors.mediumDark, label: "Medium Dark" },
    { value: 5, color: emojiSkinToneColors.dark, label: "Dark" },
];

const CATEGORY_TABS = [
    { id: EmojiCategory.SmileysAndPeople, icon: "😊", title: "Smileys & People" },
    { id: EmojiCategory.AnimalsAndNature, icon: "🐶", title: "Animals & Nature" },
    { id: EmojiCategory.FoodAndDrink, icon: "🍕", title: "Food & Drink" },
    { id: EmojiCategory.TravelAndPlaces, icon: "✈️", title: "Travel & Places" },
    { id: EmojiCategory.Activities, icon: "⚽", title: "Activities" },
    { id: EmojiCategory.Objects, icon: "💡", title: "Objects" },
    { id: EmojiCategory.Symbols, icon: "❤️", title: "Symbols" },
    { id: EmojiCategory.Flags, icon: "🏳️", title: "Flags" },
];

const QUICK_EMOJIS = ["👍", "😊", "😞", "💯", "😎"];

const DEFAULT_FLAG_BASE_URL = 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72/';

const handleActivationKey = (e: KeyboardEvent<HTMLElement>, activate: () => void) => {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activate();
    }
};

interface SkinTonePickerProps {
    skinToneOptions: typeof SKIN_TONE_OPTIONS;
    selectedSkinTone: number;
    onSelect: (tone: number) => void;
    size?: "small" | "medium";
    /** @deprecated Use `size`. */
    buttonSize?: "small" | "medium";
}

const SkinTonePicker = ({
    skinToneOptions,
    selectedSkinTone,
    onSelect,
    size,
    buttonSize,
}: SkinTonePickerProps) => (
    <>
        {skinToneOptions.map((o) => {
            const selected = selectedSkinTone === o.value;
            return (
            <RdsIconButton
                aria-label={`Skin tone: ${o.label}`}
                aria-pressed={selected}
                key={o.value}
                onClick={() => onSelect(o.value)}
                className={clsx(
                    'rds-emoji-generator__skin-tone-option',
                    selected && 'rds-emoji-generator__skin-tone-option--selected'
                )}
                style={{ backgroundColor: o.color }}
                title={o.label}
                size={size ?? buttonSize}
            />
            );
        })}
    </>
);

SkinTonePicker.displayName = 'SkinTonePicker';

export interface RdsCompEmojiGeneratorProps {
    type?: EmojiGeneratorType;
    showSkinTone?: boolean;
    showFooter?: boolean;
    skinTonePickerOpen?: boolean;
    variant?: EmojiGeneratorType;
    category?: EmojiCategory;
    onChange?: (event: SyntheticEvent, emoji: string) => void;
    /** @deprecated Use `onChange` instead. */
    onEmojiSelect?: (emoji: string) => void;
    maxEmojis?: number;
    onCategoryChange?: (category: EmojiCategory) => void;
    onMoodChange?: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>, mood: string) => void;
    onMoreClick?: () => void;
    quickReactions?: string[];
    flagBaseUrl?: string;
    localeText?: {
        searchPlaceholder?: string;
        moodPrompt?: string;
    };
    sx?: RdsBoxProps['sx'];
    className?: string;
    ref?: Ref<HTMLDivElement>;
    id?: string;
    'aria-label'?: string;
    style?: CSSProperties;
}

/** @deprecated Use `RdsCompEmojiGeneratorProps` instead. */
export type RdsEmojiGeneratorProps = RdsCompEmojiGeneratorProps;


const RdsCompEmojiGenerator = ({
    type: typeProp,
    skinTonePickerOpen,
    variant,
    category,
    showSkinTone = true,
    showFooter = true,
    onChange,
    onEmojiSelect,
    maxEmojis = 80,
    onCategoryChange,
    onMoodChange,
    onMoreClick,
    quickReactions = QUICK_EMOJIS,
    flagBaseUrl = DEFAULT_FLAG_BASE_URL,
    localeText,
    sx,
    className,
    ref,
    ...props
}: RdsCompEmojiGeneratorProps) => {
    if (onEmojiSelect !== undefined) warnDeprecatedProp('RdsCompEmojiGenerator', 'onEmojiSelect', '`onChange`');
    const searchPlaceholder = localeText?.searchPlaceholder ?? 'Search';
    const moodPrompt = localeText?.moodPrompt ?? "What's your mood?";
    const resolvedType = typeProp ?? variant ?? EmojiGeneratorType.Default;
    const skinToneExpanded = skinTonePickerOpen ?? false;
    const categoryProp = category;
    const rootRef = useRef<HTMLDivElement | null>(null);
    const setRootRef = (node: HTMLDivElement | null) => {
        rootRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
    };
    const initialCategory = categoryProp ?? EmojiCategory.SmileysAndPeople;
    const [selectedCategory, setSelectedCategory] = useState(initialCategory);
    const [prevCategoryProp, setPrevCategoryProp] = useState(categoryProp);

    if (categoryProp !== prevCategoryProp) {
        setPrevCategoryProp(categoryProp);
        setSelectedCategory(categoryProp ?? EmojiCategory.SmileysAndPeople);
    }

    const currentCategory = selectedCategory;

    const [searchTerm, setSearchTerm] = useState("");
    const [mood, setMood] = useState("");
    const [selectedSkinTone, setSelectedSkinTone] = useState(0);
    const [skinToneAnchorEl, setSkinToneAnchorEl] = useState<HTMLElement | null>(null);
    const [emojiDataReady, setEmojiDataReady] = useState(() => isEmojiDataReady());
    const [activeEmojiIndex, setActiveEmojiIndex] = useState(0);
    const gridContainerRef = useRef<HTMLDivElement | null>(null);
    const emojiCellRefs = useRef<(HTMLDivElement | null)[]>([]);

    useEffect(() => {
        let cancelled = false;
        void ensureEmojiData().then(() => {
            if (!cancelled) setEmojiDataReady(true);
        });
        return () => {
            cancelled = true;
        };
    }, []);

    const handleEmojiClick = (e: string, event: SyntheticEvent) => {
        onEmojiSelect?.(e);
        onChange?.(event, e);
    };

    const handleCategoryChange = (c: EmojiCategory) => {
        setSelectedCategory(c);
        onCategoryChange?.(c);
    };
    const handleSkinToneClick = (e: MouseEvent<HTMLElement>) => setSkinToneAnchorEl(e.currentTarget);
    const handleSkinToneClose = () => setSkinToneAnchorEl(null);
    const handleSkinToneSelect = (t: number) => { setSelectedSkinTone(t); handleSkinToneClose(); };
    const skinTonePopoverOpen = Boolean(skinToneAnchorEl);

    const filteredEmojis = useMemo(
        () => (
            !emojiDataReady
                ? []
                : mood.trim()
                    ? searchEmojis(mood, undefined, selectedSkinTone)
                    : searchTerm
                        ? searchEmojis(searchTerm, currentCategory, selectedSkinTone)
                        : getEmojisByCategory(currentCategory, selectedSkinTone)
        ),
        [emojiDataReady, mood, searchTerm, currentCategory, selectedSkinTone]
    );
    const displayEmojis = useMemo(
        () => (maxEmojis ? filteredEmojis.slice(0, maxEmojis) : filteredEmojis),
        [filteredEmojis, maxEmojis]
    );

    useEffect(() => {
        setActiveEmojiIndex(0);
        emojiCellRefs.current = [];
    }, [displayEmojis, currentCategory, searchTerm, mood]);

    const getGridColumnCount = useCallback(() => {
        const container = gridContainerRef.current;
        if (!container) return 7;
        const cells = container.querySelectorAll<HTMLElement>('.rds-emoji-generator__emoji');
        if (cells.length < 2) return 1;
        const firstTop = cells[0].offsetTop;
        let cols = 0;
        for (const cell of cells) {
            if (cell.offsetTop === firstTop) cols += 1;
            else break;
        }
        return cols || 1;
    }, []);

    const focusEmojiAt = useCallback((index: number) => {
        const next = Math.max(0, Math.min(displayEmojis.length - 1, index));
        setActiveEmojiIndex(next);
        emojiCellRefs.current[next]?.focus();
    }, [displayEmojis.length]);

    const handleEmojiGridKeyDown = useCallback((e: KeyboardEvent<HTMLElement>, emoji: string, index: number) => {
        const cols = getGridColumnCount();
        const last = displayEmojis.length - 1;
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            if (index < last) focusEmojiAt(index + 1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            if (index > 0) focusEmojiAt(index - 1);
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (index + cols <= last) focusEmojiAt(index + cols);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (index - cols >= 0) focusEmojiAt(index - cols);
        } else if (e.key === 'Home') {
            e.preventDefault();
            focusEmojiAt(0);
        } else if (e.key === 'End') {
            e.preventDefault();
            focusEmojiAt(last);
        } else {
            handleActivationKey(e, () => handleEmojiClick(emoji, e));
        }
    }, [displayEmojis.length, focusEmojiAt, getGridColumnCount, handleEmojiClick]);

    if (resolvedType === EmojiGeneratorType.QuickReactions) {
        return (
            <RdsBox ref={setRootRef} className={clsx("rds-emoji-generator rds-emoji-generator--quick", className)} sx={sx} {...props}>
                {(Array.isArray(quickReactions) ? quickReactions : QUICK_EMOJIS).map((e) => (
                    <RdsBox
                        key={e}
                        className="rds-emoji-generator__emoji rds-emoji-generator__emoji--quick"
                        role="button"
                        tabIndex={0}
                        aria-label={getEmojiLabel(e) ?? e}
                        onClick={(ev) => handleEmojiClick(e, ev)}
                        onKeyDown={(ev: KeyboardEvent<HTMLElement>) => handleActivationKey(ev, () => handleEmojiClick(e, ev))}
                    >
                        {e}
                    </RdsBox>
                ))}
                <RdsIconButton
                  aria-label="More emojis"
                    className="rds-emoji-generator__plus"
                    onClick={(ev) => (onMoreClick ? onMoreClick() : handleEmojiClick('+', ev))}
                    size="small"
                    data-testid="AddIcon"
                >
                    <span className="rds-emoji-generator__plus-icon" aria-hidden>+</span>
                </RdsIconButton>
            </RdsBox>
        );
    }

    return (
    <RdsBox ref={setRootRef} className={clsx("rds-emoji-generator", className)} sx={sx} {...props}>
            {resolvedType === EmojiGeneratorType.Default && (
                <RdsBox className="rds-emoji-generator__search">
                    <RdsBox className="rds-emoji-generator__search-container">
                        <RdsTextField
                            fullWidth
                            size="small"
                            placeholder={searchPlaceholder}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            slotProps={{
                                input: {
                                    'aria-label': searchPlaceholder,
                                    endAdornment: (
                                        <span className="rds-emoji-generator__search-icon" aria-hidden>
                                            ⌕
                                        </span>
                                    ),
                                },
                            }}
                        />
                        {showSkinTone && (
                            <RdsBox sx={{ position: 'relative' }}>
                                <RdsIconButton
                                  aria-label={`Skin tone: ${SKIN_TONE_OPTIONS[selectedSkinTone].label}`}
                                    className="rds-emoji-generator__skin-tone-button"
                                    onClick={handleSkinToneClick}
                                    style={{ backgroundColor: SKIN_TONE_OPTIONS[selectedSkinTone].color }}
                                />

                                {skinToneExpanded && (
                                    <RdsBox className="rds-emoji-generator__skin-tone-inline">
                                        <SkinTonePicker
                                            skinToneOptions={SKIN_TONE_OPTIONS}
                                            selectedSkinTone={selectedSkinTone}
                                            onSelect={handleSkinToneSelect}
                                            size="small"
                                        />
                                    </RdsBox>
                                )}
                            </RdsBox>
                        )}
                    </RdsBox>
                    {!skinToneExpanded && (
                        <RdsPopover
                            open={skinTonePopoverOpen}
                            anchorEl={skinToneAnchorEl}
                            onClose={handleSkinToneClose}
                            placement="bottom-center"
                            arrow={false}
                            container={() => rootRef.current || document.body}
                            slotProps={{ paper: { className: 'rds-emoji-generator__skin-tone-popover' } }}
                        >
                            <RdsBox className="rds-emoji-generator__skin-tone-dropdown">
                                <SkinTonePicker
                                    skinToneOptions={SKIN_TONE_OPTIONS}
                                    selectedSkinTone={selectedSkinTone}
                                    onSelect={handleSkinToneSelect}
                                />
                            </RdsBox>
                        </RdsPopover>
                    )}
                </RdsBox>
            )}

            <RdsBox className="rds-emoji-generator__categories">
                <RdsBox className="rds-emoji-generator__categories-container">
                    {CATEGORY_TABS.map(t => (
                        <RdsChip
                            key={t.id}
                            icon={
                                <span className="rds-emoji-generator__category-icon" aria-hidden>
                                    {t.icon}
                                </span>
                            }
                            size="small"
                            variant={currentCategory === t.id ? 'filled' : 'outlined'}
                            color={currentCategory === t.id ? 'primary' : 'default'}
                            onClick={() => handleCategoryChange(t.id)}
                            aria-label={t.title}
                            aria-pressed={currentCategory === t.id}
                            title={t.title}
                            className={clsx(
                              "rds-emoji-generator__category-chip",
                              currentCategory === t.id && "rds-emoji-generator__category-chip--selected"
                            )}
                        />
                    ))}
                </RdsBox>
            </RdsBox>

            <RdsBox className="rds-emoji-generator__grid">
                <RdsBox className="rds-emoji-generator__category-title">
                    <RdsTypography variant="h6" className="rds-emoji-generator__category-title-text">
                        {mood.trim() ? "Search Results" : CATEGORY_TABS.find(t => t.id === currentCategory)?.title || "Emojis"}
                    </RdsTypography>
                </RdsBox>
                <RdsBox
                    ref={gridContainerRef}
                    className="rds-emoji-generator__grid-container"
                    role="listbox"
                    aria-label={mood.trim() ? 'Search results' : CATEGORY_TABS.find(t => t.id === currentCategory)?.title ?? 'Emojis'}
                >
                    {displayEmojis.map((e, index) => (
                        <RdsBox
                            key={`${e}-${currentCategory}`}
                            ref={(node: HTMLDivElement | null) => { emojiCellRefs.current[index] = node; }}
                            className="rds-emoji-generator__emoji"
                            role="option"
                            aria-selected={index === activeEmojiIndex}
                            tabIndex={index === activeEmojiIndex ? 0 : -1}
                            aria-label={getEmojiLabel(e) ?? e}
                            onClick={(ev) => handleEmojiClick(e, ev)}
                            onFocus={() => setActiveEmojiIndex(index)}
                            onKeyDown={(ev: KeyboardEvent<HTMLElement>) => handleEmojiGridKeyDown(ev, e, index)}
                        >
                            {isFlagEmoji(e) ? (
                                <img
                                    src={twemojiUrl(e, flagBaseUrl || DEFAULT_FLAG_BASE_URL)}
                                    alt={e}
                                    className="rds-emoji-generator__emoji-image"
                                    draggable={false}
                                />
                            ) : (
                                e
                            )}
                        </RdsBox>
                    ))}
                </RdsBox>
            </RdsBox>

            {showFooter && resolvedType === EmojiGeneratorType.Default && (
                <RdsBox className="rds-emoji-generator__footer">
                    <RdsTypography className="rds-emoji-generator__footer-emoji">🙂</RdsTypography>
                    <RdsTextField
                        className="rds-emoji-generator__footer-input"
                        placeholder={moodPrompt}
                        value={mood}
                        onChange={(e) => {
                            setMood(e.target.value);
                            onMoodChange?.(e, e.target.value);
                        }}
                        fullWidth
                        variant="standard"
                        slotProps={{
                            input: {
                                'aria-label': moodPrompt,
                                disableUnderline: true,
                            },
                        }}
                    />
                </RdsBox>
            )}
        </RdsBox>
    );
};
RdsCompEmojiGenerator.displayName = 'RdsCompEmojiGenerator';
export default RdsCompEmojiGenerator;
export const RdsCompEmojiPicker = RdsCompEmojiGenerator;
export { EmojiCategory, EmojiGeneratorType } from './rds-comp-emoji-data';

function normalizeEmojiForTwemoji(emoji: string): string {
    return emoji.replace(/\uFE0F/g, '').replace(/\uFE0E/g, '');
}

function isFlagEmoji(emoji: string): boolean {
    const normalized = normalizeEmojiForTwemoji(emoji);
    return /[\u{1F1E6}-\u{1F1FF}]{2}/u.test(normalized) || /\u{1F3F4}/u.test(normalized) || /\uE006/u.test(normalized);
}

function twemojiUrl(emoji: string, baseUrl: string): string {
    const normalized = normalizeEmojiForTwemoji(emoji);
    const codepoints = Array.from(normalized).map(c => c.codePointAt(0)!.toString(16)).join('-');
    return `${baseUrl.replace(/\/?$/, '/')}${codepoints}.png`;
}
