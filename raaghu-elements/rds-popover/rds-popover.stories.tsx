import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, Typography, Box, List, ListItem, ListItemText } from '@mui/material';
import React, { useState } from 'react';
import RdsPopover from './rds-popover';
import './rds-popover.scss';

const meta: Meta<typeof RdsPopover> = {
  title: 'Elements/Popover',
  component: RdsPopover,
  parameters: {
        status: { type: 'stable' },
    layout: 'centered',
  },
  tags: ['autodocs', 'stable'],
  argTypes: {
    placement: {
      control: 'select',
      options: ['top-left', 'top-center', 'top-right', 'right-top', 'right-center', 'right-bottom', 'bottom-right', 'bottom-center', 'bottom-left', 'left-bottom', 'left-center', 'left-top'],
      description: 'Position of the popover relative to the anchor element. Organized as [side]-[alignment]',
      defaultValue: 'bottom-left',
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    placement: 'bottom-left',
    showCloseButton: false,
  },
  render: (args) => {
    const [anchorEl, setAnchorEl] = useState<Element | null>(null);

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
      setAnchorEl(null);
    };

    return (
      <Box>
        <Button variant="contained" onClick={handleClick}>
          Open Popover
        </Button>
        <RdsPopover
          {...args}
          open={Boolean(anchorEl)}
          onClose={handleClose}
          anchorEl={anchorEl}
          title="Simple Popover"
        >
          <Typography>
            This is a simple popover with some basic content.
          </Typography>
        </RdsPopover>
      </Box>
    );
  },
};
Default.parameters = { controls: { include: ['placement', 'showCloseButton'] } };

export const CustomPosition: Story = {
  argTypes: {
    placement: { table: { disable: true } },
    showCloseButton: { control: 'boolean' },
  },
  args: {
    showCloseButton: false,
    arrow: false,
  },
  render: (args) => {
    const [anchorEl, setAnchorEl] = useState<Element | null>(null);

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
      setAnchorEl(null);
    };

    return (
      <Box>
        <Button variant="contained" color="success" onClick={handleClick}>
          Open Above Button
        </Button>
        <RdsPopover
          {...args}
          open={Boolean(anchorEl)}
          onClose={handleClose}
          anchorEl={anchorEl}
          title="Custom Position"
          anchorOrigin={{
            vertical: 'top',
            horizontal: 'center',
          }}
          transformOrigin={{
            vertical: 'bottom',
            horizontal: 'center',
          }}
        >
          <Typography>
            This popover opens above the button instead of below.
          </Typography>
        </RdsPopover>
      </Box>
    );
  },
};
CustomPosition.parameters = { controls: { include: ['showCloseButton'] } };

export const WideContent: Story = {
  argTypes: {
    placement: { table: { disable: true } },
    showCloseButton: { control: 'boolean' },
  },
  args: {
    showCloseButton: false,
    arrow: false,
    width: 500,
  },
  render: (args) => {
    const [anchorEl, setAnchorEl] = useState<Element | null>(null);

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
      setAnchorEl(null);
    };

    return (
      <Box>
        <Button variant="outlined" color="warning" onClick={handleClick}>
          Open Wide Popover
        </Button>
        <RdsPopover
          {...args}
          open={Boolean(anchorEl)}
          onClose={handleClose}
          anchorEl={anchorEl}
          title="Wide Content Popover"
        >
          <Typography paragraph>
            This popover has a fixed width of 500px and contains more content to demonstrate how it handles larger amounts of text.
          </Typography>
          <Typography paragraph>
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.
          </Typography>
          <Box className="rds-popover-highlight-box">
            <Typography variant="body2">
              This is a highlighted section within the popover content.
            </Typography>
          </Box>
        </RdsPopover>
      </Box>
    );
  },
};
WideContent.parameters = { controls: { include: ['showCloseButton'] } };

export const WithCloseButton: Story = {
  argTypes: {
    placement: { table: { disable: true } },
    showCloseButton: { control: 'boolean' },
  },
  args: {
    showCloseButton: true,
    arrow: false,
  },
  render: (args) => {
    const [anchorEl, setAnchorEl] = useState<Element | null>(null);

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
      setAnchorEl(null);
    };

    return (
      <Box>
        <Button variant="outlined" onClick={handleClick}>
          Open with Close Button
        </Button>
        <RdsPopover
          {...args}
          open={Boolean(anchorEl)}
          onClose={handleClose}
          anchorEl={anchorEl}
          title="Popover with Close"
        >
          <Typography paragraph>
            This popover has a close button in the header.
          </Typography>
          <Typography>
            You can close it by clicking the X button or clicking outside.
          </Typography>
        </RdsPopover>
      </Box>
    );
  },
};
WithCloseButton.parameters = { controls: { include: ['showCloseButton'] } };

export const WithList: Story = {
  argTypes: {
    title: { control: 'text' },
    width: { control: 'number' },
    arrow: { control: 'boolean' },
    showCloseButton: { control: 'boolean' },
  },
  args: {
    title: 'Menu Options',
    width: 250,
    placement: 'bottom-left',
    arrow: false,
    showCloseButton: false,
  },
  render: (args) => {
    const [anchorEl, setAnchorEl] = useState<Element | null>(null);

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      setAnchorEl(event.currentTarget);
    };

    const handleClose = () => {
      setAnchorEl(null);
    };

    const menuItems = [
      'Profile Settings',
      'Account Information',
      'Privacy Settings',
      'Notification Preferences',
      'Help & Support',
    ];

    return (
      <Box>
        <Button variant="contained" color="secondary" onClick={handleClick}>
          Open Menu Popover
        </Button>
        <RdsPopover
          {...args}
          open={Boolean(anchorEl)}
          onClose={handleClose}
          anchorEl={anchorEl}
          className="with-list-popover"
        >
          <List dense>
            {menuItems.map((item) => (
              <ListItem 
                key={item} 
                onClick={handleClose}
                sx={{ cursor: 'pointer', '&:hover': { backgroundColor: 'action.hover' } }}
              >
                <ListItemText primary={item} />
              </ListItem>
            ))}
          </List>
        </RdsPopover>
      </Box>
    );
  },
};
WithList.parameters = { controls: { include: ['title', 'width', 'placement', 'arrow', 'showCloseButton'] } };
