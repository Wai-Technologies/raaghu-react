import { useMemo, useState } from "react";
import RdsCompAiIcon, { registerMaterialIcons, type RdsCompAiIconProps } from "./rds-comp-ai-icon";
import RdsInput from "../../raaghu-elements/rds-input/rds-input";
import RdsButton from "../../raaghu-elements/rds-button/rds-button";
import { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
import {
    AccessTime,
    AccountBalanceWalletOutlined,
    Add,
    AddCircleOutline,
    ArrowBack,
    ArrowDownward,
    ArrowForward,
    ArrowUpward,
    AutoAwesomeOutlined,
    BarChart,
    BlockOutlined,
    BoltOutlined,
    Bookmark,
    BookmarkBorder,
    BusinessOutlined,
    CalendarMonthOutlined,
    CancelOutlined,
    ChatBubbleOutline,
    Check,
    CheckCircleOutline,
    ChevronLeft,
    ChevronRight,
    Close,
    CloudDownloadOutlined,
    CloudOutlined,
    CloudUploadOutlined,
    Code,
    ContentCopyOutlined,
    CreditCardOutlined,
    DarkModeOutlined,
    DeleteOutline,
    DesktopWindowsOutlined,
    DnsOutlined,
    Download,
    EditNoteOutlined,
    EditOutlined,
    EmailOutlined,
    ErrorOutline,
    ExpandLess,
    ExpandMore,
    Favorite,
    FavoriteBorder,
    FilterAltOutlined,
    FolderOpenOutlined,
    FolderOutlined,
    ForumOutlined,
    Fullscreen,
    FullscreenExit,
    GridViewOutlined,
    HelpOutline,
    History,
    Home,
    ImageOutlined,
    InboxOutlined,
    InfoOutlined,
    InsertDriveFileOutlined,
    KeyOutlined,
    KeyboardDoubleArrowLeft,
    KeyboardDoubleArrowRight,
    LightModeOutlined,
    Link,
    List,
    LocalOfferOutlined,
    LockOpenOutlined,
    LockOutlined,
    Login,
    Logout,
    MapOutlined,
    Menu,
    MicNoneOutlined,
    MoreHoriz,
    MoreVert,
    NotificationsOutlined,
    OpenInNew,
    PaletteOutlined,
    Pause,
    PersonAddOutlined,
    PersonOutlined,
    PersonRemoveOutlined,
    PhoneIphone,
    PhoneOutlined,
    PhotoCameraOutlined,
    PictureAsPdfOutlined,
    PieChartOutline,
    PlaceOutlined,
    PlayArrow,
    PrintOutlined,
    Public,
    QrCode,
    Refresh,
    Remove,
    RemoveCircleOutline,
    SaveOutlined,
    Search,
    SendOutlined,
    Settings,
    ShareOutlined,
    ShieldOutlined,
    ShoppingBagOutlined,
    ShoppingCartOutlined,
    ShowChart,
    SkipNext,
    SkipPrevious,
    SmartToyOutlined,
    Star,
    StarBorder,
    Stop,
    StorageOutlined,
    SwapVert,
    Sync,
    TableChartOutlined,
    ThumbDownOutlined,
    ThumbUpOutlined,
    TimerOutlined,
    Translate,
    Upload,
    VideocamOutlined,
    VisibilityOffOutlined,
    VisibilityOutlined,
    VolumeOff,
    VolumeUp,
    WarningAmberOutlined,
    Wifi,
    WorkOutline,
} from "@mui/icons-material";

const advancedIcons = {
    "home": Home,
    "search": Search,
    "cog": Settings,
    "user": PersonOutlined,
    "user-plus": PersonAddOutlined,
    "user-minus": PersonRemoveOutlined,
    "sign-in": Login,
    "sign-out": Logout,
    "lock": LockOutlined,
    "lock-open": LockOpenOutlined,
    "key": KeyOutlined,
    "shield": ShieldOutlined,
    "eye": VisibilityOutlined,
    "eye-slash": VisibilityOffOutlined,
    "bell": NotificationsOutlined,
    "envelope": EmailOutlined,
    "inbox": InboxOutlined,
    "send": SendOutlined,
    "comment": ChatBubbleOutline,
    "comments": ForumOutlined,
    "phone": PhoneOutlined,
    "video": VideocamOutlined,
    "microphone": MicNoneOutlined,
    "camera": PhotoCameraOutlined,
    "image": ImageOutlined,
    "file": InsertDriveFileOutlined,
    "file-pdf": PictureAsPdfOutlined,
    "file-edit": EditNoteOutlined,
    "folder": FolderOutlined,
    "folder-open": FolderOpenOutlined,
    "copy": ContentCopyOutlined,
    "pencil": EditOutlined,
    "trash": DeleteOutline,
    "plus": Add,
    "minus": Remove,
    "times": Close,
    "check": Check,
    "check-circle": CheckCircleOutline,
    "times-circle": CancelOutlined,
    "plus-circle": AddCircleOutline,
    "minus-circle": RemoveCircleOutline,
    "info-circle": InfoOutlined,
    "exclamation-triangle": WarningAmberOutlined,
    "exclamation-circle": ErrorOutline,
    "question-circle": HelpOutline,
    "ban": BlockOutlined,
    "star": StarBorder,
    "star-fill": Star,
    "heart": FavoriteBorder,
    "heart-fill": Favorite,
    "bookmark": BookmarkBorder,
    "bookmark-fill": Bookmark,
    "thumbs-up": ThumbUpOutlined,
    "thumbs-down": ThumbDownOutlined,
    "calendar": CalendarMonthOutlined,
    "clock": AccessTime,
    "history": History,
    "stopwatch": TimerOutlined,
    "refresh": Refresh,
    "sync": Sync,
    "download": Download,
    "upload": Upload,
    "cloud": CloudOutlined,
    "cloud-upload": CloudUploadOutlined,
    "cloud-download": CloudDownloadOutlined,
    "share-alt": ShareOutlined,
    "link": Link,
    "external-link": OpenInNew,
    "filter": FilterAltOutlined,
    "sort-alt": SwapVert,
    "bars": Menu,
    "ellipsis-h": MoreHoriz,
    "ellipsis-v": MoreVert,
    "th-large": GridViewOutlined,
    "list": List,
    "table": TableChartOutlined,
    "chart-bar": BarChart,
    "chart-line": ShowChart,
    "chart-pie": PieChartOutline,
    "shopping-cart": ShoppingCartOutlined,
    "shopping-bag": ShoppingBagOutlined,
    "wallet": AccountBalanceWalletOutlined,
    "credit-card": CreditCardOutlined,
    "tag": LocalOfferOutlined,
    "globe": Public,
    "map-marker": PlaceOutlined,
    "map": MapOutlined,
    "building": BusinessOutlined,
    "briefcase": WorkOutline,
    "print": PrintOutlined,
    "save": SaveOutlined,
    "qrcode": QrCode,
    "wifi": Wifi,
    "desktop": DesktopWindowsOutlined,
    "mobile": PhoneIphone,
    "code": Code,
    "database": StorageOutlined,
    "server": DnsOutlined,
    "bolt": BoltOutlined,
    "sun": LightModeOutlined,
    "moon": DarkModeOutlined,
    "palette": PaletteOutlined,
    "language": Translate,
    "sparkles": AutoAwesomeOutlined,
    "android": SmartToyOutlined,
    "arrow-up": ArrowUpward,
    "arrow-down": ArrowDownward,
    "arrow-left": ArrowBack,
    "arrow-right": ArrowForward,
    "chevron-up": ExpandLess,
    "chevron-down": ExpandMore,
    "chevron-left": ChevronLeft,
    "chevron-right": ChevronRight,
    "angle-double-left": KeyboardDoubleArrowLeft,
    "angle-double-right": KeyboardDoubleArrowRight,
    "play": PlayArrow,
    "pause": Pause,
    "stop": Stop,
    "step-forward": SkipNext,
    "step-backward": SkipPrevious,
    "volume-up": VolumeUp,
    "volume-off": VolumeOff,
    "window-maximize": Fullscreen,
    "window-minimize": FullscreenExit,
};

registerMaterialIcons(advancedIcons);

const advancedIconNames = [...Object.keys(advancedIcons), "person-outline", "users"].sort();

const meta: Meta<typeof RdsCompAiIcon> = {
    title: "Components/AI ChatBox/Icon",
    component: RdsCompAiIcon,
    parameters: {
        status: { type: "stable" },
        layout: "padded",
    },
    tags: ["autodocs", "stable"],
    argTypes: {
        className: { control: "text", description: "CSS class applied to the rendered icon." },
        sx: { control: "object", description: "MUI system styles applied to the rendered icon." },
        ref: { control: false, description: "React ref to the rendered icon element; assign it in code." },
        svgIcon: { control: false, description: "Custom SVG icon component." },
        color: {
            options: [
                "primary",
                "success",
                "error",
                "warning",
                "light",
                "secondary",
                "dark",
            ],
            control: { type: "select" },
        },
        name: {
            options: ["person-outline", "users"],
            control: { type: "select" },
            description:
                "Material-UI icon name (can be extended using registerMaterialIcon)",
        },
    },
};

export default meta;
type Story = StoryObj<typeof RdsCompAiIcon>;

export const Default: Story = {
    args: {
        name: "person-outline",
        width: "24px",
        height: "24px",
        fill: false,
        stroke: true,
        color: "primary",
        cursorPointer: true,
    },
    play: async ({ canvasElement }) => {
        const el = canvasElement.firstElementChild;
        expect(el).toBeTruthy();
    },
};

Default.parameters = {
    controls: {
        include: [
            "name",
            "width",
            "height",
            "color",
            "cursorPointer",
            "className",
            "sx",
            "ref",
        ],
    },
};

const AdvancedIconGallery = ({ width, height, color }: RdsCompAiIconProps) => {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState("");

    const filteredNames = useMemo(() => {
        const search = query.trim().toLowerCase();
        return search ? advancedIconNames.filter((iconName) => iconName.includes(search)) : advancedIconNames;
    }, [query]);

    return (
        <div className="rds-comp-ai-icon__gallery">
            <div className="rds-comp-ai-icon__gallery-toolbar">
                <div className="rds-comp-ai-icon__gallery-search">
                    <RdsInput
                        size="small"
                        placeholder="Search icons"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        startIcon={<Search fontSize="small" />}
                        slotProps={{ htmlInput: { "aria-label": "Search icons", type: "search" } }}
                    />
                </div>
                <span className="rds-comp-ai-icon__gallery-count" aria-live="polite">
                    {filteredNames.length} of {advancedIconNames.length} icons
                </span>
            </div>
            <div className="rds-comp-ai-icon__gallery-usage" data-testid="icon-gallery-usage">
                {selected ? (
                    <>
                        <RdsCompAiIcon name={selected} width={width} height={height} color={color} fill stroke={false} position="top-left" aria-hidden="true" />
                        <code className="rds-comp-ai-icon__gallery-code">{`<RdsCompAiIcon name="${selected}" />`}</code>
                    </>
                ) : (
                    <span>Select an icon to see how to use it.</span>
                )}
            </div>
            {filteredNames.length ? (
                <ul className="rds-comp-ai-icon__gallery-grid" aria-label="Icons">
                    {filteredNames.map((iconName) => {
                        const isSelected = selected === iconName;
                        return (
                            <li key={iconName} className="rds-comp-ai-icon__gallery-item">
                                <RdsButton
                                    variant="outlined"
                                    layout="text-only"
                                    textCase="unset"
                                    selected={isSelected}
                                    className="rds-comp-ai-icon__gallery-tile"
                                    aria-pressed={isSelected}
                                    title={iconName}
                                    onClick={() => setSelected(iconName)}
                                >
                                    <RdsCompAiIcon name={iconName} width={width} height={height} color={color} fill stroke={false} position="top-left" aria-hidden="true" />
                                    <span className="rds-comp-ai-icon__gallery-label">{iconName}</span>
                                </RdsButton>
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <p className="rds-comp-ai-icon__gallery-empty">No icons match "{query}".</p>
            )}
        </div>
    );
};

export const Advanced: Story = {
    args: {
        width: "24px",
        height: "24px",
        color: "primary",
    },
    render: (args) => <AdvancedIconGallery {...args} />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const tiles = canvas.getAllByRole("button");
        expect(tiles.length).toBe(advancedIconNames.length);

        fireEvent.change(canvas.getByLabelText("Search icons"), { target: { value: "arrow" } });
        await waitFor(() => {
            const arrowTiles = canvas.getAllByRole("button");
            expect(arrowTiles.length).toBeLessThan(advancedIconNames.length);
            arrowTiles.forEach((tile) => expect(tile.textContent).toContain("arrow"));
        });

        const firstArrowTile = canvas.getAllByRole("button")[0];
        await userEvent.click(firstArrowTile);
        await waitFor(() => expect(firstArrowTile).toHaveAttribute("aria-pressed", "true"));
        expect(canvas.getByTestId("icon-gallery-usage").textContent).toContain(`name="${firstArrowTile.textContent}"`);

        fireEvent.change(canvas.getByLabelText("Search icons"), { target: { value: "" } });
        await waitFor(() => expect(canvas.getAllByRole("button").length).toBe(advancedIconNames.length));
    },
};

Advanced.parameters = {
    controls: {
        include: ["width", "height", "color"],
    },
};
