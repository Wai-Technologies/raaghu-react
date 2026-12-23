import type { Meta, StoryObj } from '@storybook/react-vite';
import RdsBox from './rds-box';
import {Typography } from '@mui/material';
import RdsButton from '../rds-button/rds-button';
import { expect } from 'storybook/test';

const meta: Meta<typeof RdsBox> = {
  title: 'Elements/Box',
  component: RdsBox,
  parameters: {
        status: { type: 'stable' },
    layout: 'centered',
    controls: { include: ['children'] },
    docs: {
      story: {
        inline: true
      }
    }
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    children: { 
      control: { type: 'text' },
      description: 'Content to display inside the box'
    },
    className: { table: { disable: true }, control: false },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    children: 'This is a Box component',
  },
  render: (args) => <RdsBox {...args} className="rds-box--default" />,
  parameters: {
    docs: {
      source: {
        code: `<RdsBox>
        This is a Box component
        </RdsBox>`
      }
    }
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.firstChild).toBeTruthy();
  },
};

export const WithPadding: Story = {
  args: {
    children: 'Box with padding',
  },
  render: (args) => <RdsBox {...args} className="rds-box--with-padding" />,
  parameters: {
    docs: {
      source: {
        code: `<RdsBox>
        Box with padding
        </RdsBox>`
      }
    }
  }
};

export const WithMargin: Story = {
  args: {
    children: 'Box with margin',
  },
  render: (args) => <RdsBox {...args} className="rds-box--with-margin" />,
  parameters: {
    docs: {
      source: {
        code: `<RdsBox>
        Box with margin
        </RdsBox>`
      }
    }
  }
};

const flexButtonVariants = ['filled', 'outlined', 'transparent'] as const;

const splitItems = (children: unknown) =>
  String(children ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

export const FlexContainer: Story = {
  args: {
    children: 'Button 1, Button 2, Button 3',
  },
  argTypes: {
    children: {
      control: { type: 'text' },
      description: 'Comma-separated button labels, one button per entry',
    },
  },
  render: ({ children, ...args }) => (
    <RdsBox {...args} className="rds-box--flex-container">
      {splitItems(children).map((label, index) => (
        <RdsButton
          key={`${label}-${index}`}
          color="primary"
          layout="text-only"
          shape="rectangle"
          size="medium"
          variant={flexButtonVariants[index % flexButtonVariants.length]}
          textCase="capitalize"
        >
          {label}
        </RdsButton>
      ))}
    </RdsBox>
  ),
  parameters: {
    docs: {
      source: {
        code: `<RdsBox>
  <RdsButton
    color="primary"
    layout="text-only"
    shape="rectangle"
    size="medium"
    variant="filled"
    text="Button 1"
    textCase="capitalize"
  />
  <RdsButton
    color="primary"
    layout="text-only"
    shape="rectangle"
    size="medium"
    variant="outlined"
    text="Button 2"
    textCase="capitalize"
  />
  <RdsButton
    color="primary"
    layout="text-only"
    shape="rectangle"
    size="medium"
    variant="transparent"
    text="Button 3"
    textCase="capitalize"
  />
</RdsBox>`
      }
    }
  }
};

export const GridContainer: Story = {
  args: {
    children: 'Item 1, Item 2, Item 3, Item 4',
  },
  argTypes: {
    children: {
      control: { type: 'text' },
      description: 'Comma-separated item labels, one grid item per entry',
    },
  },
  render: ({ children, ...args }) => (
    <RdsBox {...args} className="rds-box--grid-container">
      {splitItems(children).map((label, index) => (
        <Typography key={`${label}-${index}`}>{label}</Typography>
      ))}
    </RdsBox>
  ),
  parameters: {
    docs: {
      source: {
        code: `<RdsBox>
        <Typography>Item 1</Typography>
        <Typography>Item 2</Typography>
        <Typography>Item 3</Typography>
        <Typography>Item 4</Typography>
        </RdsBox>`
      }
    }
  }
};

export const CustomComponent: Story = {
  args: {
    component: 'section',
    children: 'This Box renders as a section element',
  },
  render: (args) => <RdsBox {...args} className="rds-box--custom-component" />,
  parameters: {
    docs: {
      source: {
        code: `<RdsBox component="section">
        This Box renders as a section element
        </RdsBox>`
      }
    }
  }
};

