import React from 'react';
import { render } from '@testing-library/react';
import RdsAccordion from '../../rds-accordion/rds-accordion';
import RdsAlert from '../../rds-alert/rds-alert';
import RdsAutocomplete from '../../rds-autocomplete/rds-autocomplete';
import RdsBadge from '../../rds-badge/rds-badge';
import RdsButton from '../../rds-button/rds-button';
import RdsButtonDropdown from '../../rds-button-dropdown/rds-button-dropdown';
import RdsCard from '../../rds-card/rds-card';
import RdsCheckbox from '../../rds-checkbox/rds-checkbox';
import RdsInput from '../../rds-input/rds-input';
import RdsModal from '../../rds-modal/rds-modal';
import RdsMultiLevelMenu from '../../rds-multi-level-menu/rds-multi-level-menu';
import RdsSnackbar from '../../rds-snackbar/rds-snackbar';
import RdsTabs from '../../rds-tabs/rds-tabs';
import RdsTextArea from '../../rds-text-area/rds-text-area';
import RdsCompESignature from '../../../raaghu-components/rds-comp-e-signature/rds-comp-e-signature';
import RdsCompToast from '../../../raaghu-components/rds-comp-toast/rds-comp-toast';
import { ImageGalleryCard } from '../../../raaghu-components/rds-comp-adaptive-cards/rds-comp-adaptive-cards-helpers';

type Case = [component: string, prop: string, element: React.ReactElement];

const dropdownOptions = [{ id: 1, label: 'One' }];
const tabs = [{ id: 1, label: 'One' }];
const toastBase = {} as unknown as Pick<React.ComponentProps<typeof RdsCompToast>, 'subText' | 'layout' | 'leadingIcon'>;

const cases: Case[] = [
  ['RdsButton', 'state', <RdsButton state="hover" />],
  ['RdsAccordion', 'state', <RdsAccordion title="t" state="selected">c</RdsAccordion>],
  ['RdsAutocomplete', 'state', <RdsAutocomplete options={[]} state="expanded" />],
  ['RdsButtonDropdown', 'state', <RdsButtonDropdown options={dropdownOptions} state="default" />],
  ['RdsButtonDropdown', 'buttonState', <RdsButtonDropdown options={dropdownOptions} buttonState="default" />],
  ['RdsButtonDropdown', 'showSearch', <RdsButtonDropdown options={dropdownOptions} showSearch />],
  ['RdsButtonDropdown', 'showUserAvatar', <RdsButtonDropdown options={dropdownOptions} showUserAvatar />],
  ['RdsButtonDropdown', 'showRadio', <RdsButtonDropdown options={dropdownOptions} showRadio />],
  ['RdsButtonDropdown', 'isShowLeftIcon', <RdsButtonDropdown options={dropdownOptions} isShowLeftIcon />],
  ['RdsButtonDropdown', 'isShowRightIcon', <RdsButtonDropdown options={dropdownOptions} isShowRightIcon />],
  ['RdsCard', 'state', <RdsCard state="hover" />],
  ['RdsCheckbox', 'isDisabled', <RdsCheckbox isDisabled />],
  ['RdsCheckbox', 'state', <RdsCheckbox state="hover" />],
  ['RdsInput', 'state', <RdsInput state="active" />],
  ['RdsInput', 'showIcon', <RdsInput showIcon />],
  ['RdsInput', 'iconPosition', <RdsInput iconPosition="start" />],
  ['RdsInput', 'icon', <RdsInput icon={<span />} />],
  ['RdsModal', 'headerChrome', <RdsModal visibility="open" title="t" headerChrome="plain" onClose={() => undefined} />],
  ['RdsMultiLevelMenu', 'state', <RdsMultiLevelMenu options={[{ label: 'One' }]} state="hover" />],
  ['RdsTabs', 'state', <RdsTabs tabs={tabs} state="hover" />],
  ['RdsTextArea', 'state', <RdsTextArea state={'Active' as never} />],
  ['RdsAlert', 'showIcon', <RdsAlert showIcon />],
  ['RdsAlert', 'showTitle', <RdsAlert showTitle />],
  ['RdsAlert', 'showDescription', <RdsAlert showDescription />],
  ['RdsAlert', 'multiline', <RdsAlert multiline />],
  ['RdsAlert', 'showLink', <RdsAlert showLink />],
  ['RdsAlert', 'showSecondary', <RdsAlert showSecondary />],
  ['RdsAlert', 'showPrimary', <RdsAlert showPrimary />],
  ['RdsAlert', 'showButtons', <RdsAlert showButtons />],
  ['RdsAlert', 'type', <RdsAlert type="info" />],
  ['RdsAlert', 'severity', <RdsAlert severity="info" />],
  ['RdsBadge', 'state', <RdsBadge state="default" />],
  ['RdsSnackbar', 'severity', <RdsSnackbar open severity="info"><span>m</span></RdsSnackbar>],
  ['RdsCompESignature', 'signatureData', <RdsCompESignature signatureData={null} />],
  ['RdsCompToast', 'showHeader', <RdsCompToast {...toastBase} showHeader />],
  ['RdsCompToast', 'showLeading', <RdsCompToast {...toastBase} showLeading />],
  ['RdsCompToast', 'showDismiss', <RdsCompToast {...toastBase} showDismiss />],
  ['RdsCompToast', 'showSubText', <RdsCompToast {...toastBase} showSubText />],
  ['RdsCompToast', 'severity', <RdsCompToast {...toastBase} severity={'info' as never} />],
  ['RdsCompToast', 'state', <RdsCompToast {...toastBase} state={'info' as never} />],
  ['ImageGalleryCard', 'closeIcon', <ImageGalleryCard images={[]} closeIcon />],
];

describe('deprecated props warn once in development', () => {
  let warn: jest.SpyInstance;

  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    warn.mockRestore();
  });

  it.each(cases)('%s `%s`', (component, prop, element) => {
    const { rerender } = render(element);
    rerender(element);
    const marker = `[${component}] The \`${prop}\` prop is deprecated`;
    const matching = warn.mock.calls.filter(([message]) => typeof message === 'string' && message.startsWith(marker));
    expect(matching).toHaveLength(1);
  });
});
