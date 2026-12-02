import { useCallback, useMemo, useState } from "react";
import clsx from 'clsx';
import "./rds-comp-adaptive-cards.scss";
import RdsBox from "../../raaghu-elements/rds-box/rds-box";
import RdsTypography from "../../raaghu-elements/rds-typography/rds-typography";
import RdsStack from "../../raaghu-elements/rds-stack/rds-stack";
import RdsButtonDropdown from "../../raaghu-elements/rds-button-dropdown/rds-button-dropdown";
import RdsButton from "../../raaghu-elements/rds-button/rds-button";
import RdsCardDetail from "../../raaghu-elements/rds-card-detail/rds-card-detail";
import { CardHeader, CardContent, CardActions, IconButton } from "@mui/material";
import Close from '@mui/icons-material/Close';
import ExpandMore from '@mui/icons-material/ExpandMore';
import {
  FootballScorecardCard,
  ActivityUpdateCard,
  CalendarReminderForm,
  RestaurantOrderForm,
  ImageGalleryCard,
  InputFormCard,
  AdaptiveCardProps,
} from "./rds-comp-adaptive-cards-helpers";
import { capitalizeFirstWord } from "./rds-comp-adaptive-cards-utils";

type FootballProps = {
  leagueName?: string;
  leagueAvatar?: string;
  isLive?: boolean;
  date?: string;
  isFinal?: boolean;
  homeTeam?: {
    name?: string;
    logo?: string;
    status?: string;
  };
  awayTeam?: {
    name?: string;
    logo?: string;
    status?: string;
  };
  homeScore?: number;
  awayScore?: number;
  time?: string;
  finalText?: string;
};

type ActivityProps = {
  avatar?: string;
  name?: string;
  date?: string;
  radioOptions?: { value: string; label: string; desc: string }[];
};

const ALLOWED_BUTTON_STYLES = ["filled", "outlined", "transparent"] as const;
type ButtonStyle = (typeof ALLOWED_BUTTON_STYLES)[number];

const VARIANT_DEFAULTS = {
  cardTitle: "Title",
  showHeader: false,
  showBtn1: false,
  showBtn2: false,
  btn1style: "transparent",
  btn2style: "filled",
  btn1Label: "Cancel",
  btn2Label: "Done",
  type: "Default",
  closeIcon: false,
  label: "",
  smallText: "",
};

const getRdsButtonStyle = (style: unknown): ButtonStyle =>
  ALLOWED_BUTTON_STYLES.includes(style as ButtonStyle) ? (style as ButtonStyle) : "filled";

const RdsCompAdaptiveCards = (props: AdaptiveCardProps) => {
  const type = props.type || "Default";
  const merged = useMemo(() => ({ ...VARIANT_DEFAULTS, ...props }), [props]);

  const {
    showHeader,
    cardTitle,
    showBtn1,
    showBtn2,
    btn1style,
    btn2style,
    btn1Label,
    btn2Label,
    smallText,
    cardText,
    closeIcon,
    label,
    images,
    leagueName,
    leagueAvatar,
    isLive,
    matchDate,
    isFinal,
    homeTeamName,
    homeTeamLogo,
    homeTeamStatus,
    awayTeamName,
    awayTeamLogo,
    awayTeamStatus,
    homeScore,
    awayScore,
    time,
    footballProps = {} as Partial<FootballProps>,
    activityProps = {} as Partial<ActivityProps>,
  } = merged;

  const showTitleIcon = props.showTitleIcon ?? props.showDismiss ?? false;
  const resolvedBtn1Style = getRdsButtonStyle(btn1style);
  const resolvedBtn2Style = getRdsButtonStyle(btn2style);
  // Input form and restaurant order buttons stay filled unless btn1style is passed, matching the previous look.
  const formBtn1Style: ButtonStyle = props.btn1style ? resolvedBtn1Style : "filled";

  const calendarLabel =
    type === "CalenderReminder" ? label || VARIANT_DEFAULTS.label : label;
  const calendarSmallText =
    type === "CalenderReminder" ? smallText || VARIANT_DEFAULTS.smallText : smallText;
  const inputFormLabel = type === "InputForm" ? label || VARIANT_DEFAULTS.label : undefined;
  const inputFormSmallText =
    type === "InputForm" ? smallText || VARIANT_DEFAULTS.smallText : undefined;

  const [entree, setEntree] = useState("");
  const [side, setSide] = useState("");
  const [drink, setDrink] = useState("");
  const [visible, setVisible] = useState(true);

  const handleDismiss = useCallback(() => setVisible(false), []);

  const activityDropdownOptions = useMemo(
    () =>
      (activityProps?.radioOptions ?? []).map((opt, idx) => ({
        id: opt.value ?? idx,
        label: opt.label,
        size: "small" as const,
        styleType: "outline" as const,
        avatarSrc: undefined,
        checked: undefined,
        disabled: undefined,
      })),
    [activityProps?.radioOptions]
  );

  if (!visible) return null;

  if (type === "ImageGallery") {
    return (
      <ImageGalleryCard
        cardTitle={cardTitle}
        smallText={smallText}
        images={images || []}
        showHeader={showHeader}
        closeIcon={closeIcon}
        showTitleIcon={showTitleIcon}
      />
    );
  }

  if (type === "FootballScorecard") {
    return (
      <FootballScorecardCard
        leagueName={leagueName ?? footballProps?.leagueName ?? ""}
        leagueAvatar={leagueAvatar ?? footballProps?.leagueAvatar ?? ""}
        isLive={isLive ?? footballProps?.isLive ?? false}
        date={matchDate ?? footballProps?.date ?? ""}
        isFinal={isFinal ?? footballProps?.isFinal ?? false}
        homeTeam={{
          name: homeTeamName ?? footballProps?.homeTeam?.name ?? "",
          logo: homeTeamLogo ?? footballProps?.homeTeam?.logo ?? "",
          status: homeTeamStatus ?? footballProps?.homeTeam?.status ?? "",
        }}
        awayTeam={{
          name: awayTeamName ?? footballProps?.awayTeam?.name ?? "",
          logo: awayTeamLogo ?? footballProps?.awayTeam?.logo ?? "",
          status: awayTeamStatus ?? footballProps?.awayTeam?.status ?? "",
        }}
        homeScore={homeScore ?? footballProps?.homeScore ?? 0}
        awayScore={awayScore ?? footballProps?.awayScore ?? 0}
        time={time ?? footballProps?.time ?? ""}
        finalText={merged.finalText ?? footballProps?.finalText ?? "Final"}
        closeIcon={false}
      />
    );
  }

  return (
    visible && (
      <RdsCardDetail
        variant="outlined"
        elevation={0}
        className={clsx("rds-adaptive-cards", "rds-adaptive-cards--default")}
      >
        {type === "Default" ? (
          <RdsBox className="custom-box">
            <RdsStack
              direction="row"
              sx={{ alignItems: 'center' }}
              spacing={1}
              className="custom-box__title-stack"
            >
              {showTitleIcon && <RdsBox className="custom-box__circle" />}
              {showHeader && (
                <RdsTypography variant="h5" className="custom-box__title-text">
                  {cardTitle}
                </RdsTypography>
              )}
              <RdsBox sx={{ flex: 1 }} />
              {closeIcon && (
                <IconButton
                  aria-label="Close"
                  size="small"
                  className="custom-box__close-icon"
                  onClick={handleDismiss}
                >
                  <Close />
                </IconButton>
              )}
            </RdsStack>
            {smallText && (
              <RdsTypography variant="body2" color="text.secondary" sx={{ ml: 2 }}>
                {smallText}
              </RdsTypography>
            )}
            <RdsBox className="custom-box__slot">
              <RdsTypography variant="body1" color="text.secondary">
                {cardText || "Instance Slot"}
              </RdsTypography>
            </RdsBox>
            <RdsStack
              direction="row"
              sx={{ justifyContent: 'flex-end' }}
              spacing={2}
              className="custom-box__actions"
            >
              {showBtn1 && (
                <RdsButton
                  variant={resolvedBtn1Style}
                  className={clsx(
                    "custom-box__button--cancel",
                    resolvedBtn1Style === "filled" && "rds-button__primary"
                  )}
                >
                  {btn1Label}
                </RdsButton>
              )}
              {showBtn2 && (
                <RdsButton
                  variant={resolvedBtn2Style}
                  className={clsx(
                    "custom-box__button--done",
                    resolvedBtn2Style === "filled" && "rds-button__primary"
                  )}
                >
                  {btn2Label}
                </RdsButton>
              )}
            </RdsStack>
          </RdsBox>
        ) : (
          <>
            <CardHeader
              className="rds-adaptive-cards__header"
              title={
                showHeader && (
                  <RdsStack
                    direction="row"
                    spacing={2}
                    sx={{ alignItems: 'center' }}
                    className="rds-adaptive-cards__header-title-row"
                  >
                    {showTitleIcon && <RdsBox className="rds-adaptive-cards__title-icon" />}
                    <RdsTypography
                      variant="h5"
                      className="rds-adaptive-cards__title"
                      sx={{ fontWeight: 600 }}
                    >
                      {cardTitle}
                    </RdsTypography>
                  </RdsStack>
                )
              }
              action={
                closeIcon && (
                  <IconButton
                    aria-label="Close"
                    size="small"
                    className="rds-adaptive-cards__close-btn"
                    onClick={handleDismiss}
                  >
                    <Close />
                  </IconButton>
                )
              }
            />

            <CardContent className="rds-adaptive-cards__content">
              {type === "CalenderReminder" && (
                <CalendarReminderForm
                  label={calendarLabel}
                  smallText={calendarSmallText}
                  placeholder={props.calendarReminderPlaceholder}
                  calendarReminderLabel={props.calendarReminderLabel}
                  sideOptions={props.options || props.sideOptions}
                  selectPlaceholder={props.sidePlaceholder}
                  snoozeLabel={props.snoozeLabel}
                  lateLabel={props.lateLabel}
                  showBtn1={showBtn1}
                  showBtn2={showBtn2}
                  btn1Label={props.snoozeLabel ? undefined : btn1Label}
                  btn2Label={props.lateLabel ? undefined : btn2Label}
                  // Both outlined unless btn1style/btn2style are passed, matching the previous look.
                  btn1Variant={props.btn1style ? resolvedBtn1Style : undefined}
                  btn2Variant={props.btn2style ? resolvedBtn2Style : undefined}
                />
              )}
              {type === "InputForm" && (
                <InputFormCard
                  label={inputFormLabel}
                  smallText={inputFormSmallText}
                  nameLabel={props.nameLabel}
                  namePlaceholder={props.namePlaceholder}
                  emailLabel={props.emailLabel}
                  emailPlaceholder={props.emailPlaceholder}
                  phoneLabel={props.phoneLabel}
                  phonePlaceholder={props.phonePlaceholder}
                  requiredText={props.requiredText}
                  nameValue={props.nameValue}
                  emailValue={props.emailValue}
                  phoneValue={props.phoneValue}
                  onNameChange={props.onNameChange}
                  onEmailChange={props.onEmailChange}
                  onPhoneChange={props.onPhoneChange}
                  nameError={props.nameError}
                  emailError={props.emailError}
                  phoneError={props.phoneError}
                />
              )}
              {type === "ActivityUpdateCard" && (
                <div className="rds-adaptive-cards__activity-update-wrapper">
                  <ActivityUpdateCard
                    avatar={activityProps?.avatar ?? ""}
                    name={props.name ?? activityProps?.name ?? ""}
                    date={props.date ?? activityProps?.date ?? ""}
                    cardText={props.cardText}
                    radioOptions={activityProps?.radioOptions ?? []}
                  />
                </div>
              )}
              {type === "RestaurantOrder" && (
                <RestaurantOrderForm
                  entree={entree}
                  setEntree={setEntree}
                  side={side}
                  setSide={setSide}
                  drink={drink}
                  setDrink={setDrink}
                  entreeLabel={props.entreeLabel}
                  entreePlaceholder={props.entreePlaceholder}
                  entreeOptions={props.entreeOptions}
                  sideLabel={props.sideLabel}
                  sidePlaceholder={props.sidePlaceholder}
                  sideOptions={props.sideOptions}
                  drinkLabel={props.drinkLabel}
                  drinkPlaceholder={props.drinkPlaceholder}
                  drinkOptions={props.drinkOptions}
                  entreeValue={props.entreeValue}
                  sideValue={props.sideValue}
                  drinkValue={props.drinkValue}
                  onEntreeChange={props.onEntreeChange}
                  onSideChange={props.onSideChange}
                  onDrinkChange={props.onDrinkChange}
                />
              )}
            </CardContent>

            <CardActions
              className={clsx(
                "rds-adaptive-cards__actions",
                type === "InputForm" && "rds-adaptive-cards__actions--input-form",
                type === "RestaurantOrder" && "rds-adaptive-cards__actions--restaurant-order",
                type === "ActivityUpdateCard" && "rds-adaptive-cards__actions--activity-update"
              )}
            >
              {type === "RestaurantOrder" ? (
                showBtn1 ? (
                  <RdsButton
                    textCase="unset"
                    variant={formBtn1Style}
                    className={clsx(
                      "rds-adaptive-cards__action-btn rds-adaptive-cards__action-btn--restaurant-order",
                      formBtn1Style === "filled" && "rds-button__primary"
                    )}
                    fullWidth
                    onClick={props.onBtn1Click}
                  >
                    {btn1Label}
                  </RdsButton>
                ) : null
              ) : type === "CalenderReminder" ? null : (
                <>
                  {showBtn1 &&
                    (type === "InputForm" ? (
                      <RdsButton
                        textCase="unset"
                        variant={formBtn1Style}
                        className={clsx(
                          "rds-adaptive-cards__action-btn rds-adaptive-cards__action-btn--input-form-button",
                          formBtn1Style === "filled" && "rds-button__primary"
                        )}
                        fullWidth
                        onClick={props.onBtn1Click}
                      >
                        {btn1Label}
                      </RdsButton>
                    ) : type === "ActivityUpdateCard" ? (
                      <RdsButtonDropdown
                        // Outlined unless btn1style is passed, matching the previous look.
                        variant={props.btn1style ? resolvedBtn1Style : "outlined"}
                        options={activityDropdownOptions}
                        onChange={() => {}}
                        showRadio={true}
                        showUserAvatar={true}
                        multiple={false}
                        showLeftIcon={false}
                        endIcon={<ExpandMore />}
                      >
                        {btn1Label}
                      </RdsButtonDropdown>
                    ) : (
                      <RdsButton
                        textCase="unset"
                        variant={resolvedBtn1Style}
                        className={clsx(
                          "rds-adaptive-cards__action-btn",
                          type === "RestaurantOrder" && "rds-adaptive-cards__action-btn--restaurant-order",
                          type === "ActivityUpdateCard" && "rds-adaptive-cards__action-btn--activity",
                          resolvedBtn1Style === "filled" && "rds-button__primary"
                        )}
                        size={type === "RestaurantOrder" ? "small" : undefined}
                      >
                        {btn1Label}
                      </RdsButton>
                    ))}
                  {showBtn2 &&
                    type !== "InputForm" && (
                      <RdsButton
                        textCase="unset"
                        variant={resolvedBtn2Style}
                        className={clsx(
                          "rds-adaptive-cards__action-btn",
                          type === "ActivityUpdateCard" && "rds-adaptive-cards__action-btn--activity",
                          resolvedBtn2Style === "filled" && "rds-button__primary"
                        )}
                        size="medium"
                      >
                        {capitalizeFirstWord(btn2Label)}
                      </RdsButton>
                    )}
                </>
              )}
            </CardActions>
          </>
        )}
      </RdsCardDetail>
    )
  );
};

RdsCompAdaptiveCards.displayName = "RdsCompAdaptiveCards";
export default RdsCompAdaptiveCards;
