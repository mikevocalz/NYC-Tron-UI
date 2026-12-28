import React from 'react';
import { Text } from 'react-native';
import { Button } from '@nyc-tron/ui/components/Button';

export default {
  id: 'tron-ui-button',
  title: 'UI/Button',
  component: Button,
  args: {
    title: 'Save changes',
    variant: 'primary',
    size: 'md',
    disabled: false,
    loading: false,
  },
  argTypes: {
    title: { control: 'text' },
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'ghost', 'danger'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    disabled: { control: 'boolean' },
    loading: { control: 'boolean' },
    icon: { control: false },
    onPress: { action: 'pressed' },
  },
};

export const Default = {};
export const Secondary = { args: { variant: 'secondary', title: 'Cancel' } };
export const Danger = { args: { variant: 'danger', title: 'Delete' } };
export const Ghost = { args: { variant: 'ghost', title: 'Skip' } };
export const Small = { args: { size: 'sm' } };
export const Large = { args: { size: 'lg' } };
export const Disabled = { args: { disabled: true } };
export const Loading = { args: { loading: true, title: 'Saving' } };
export const WithIcon = {
  args: { title: 'Add item' },
  render: (args: React.ComponentProps<typeof Button>) => (
    <Button {...args} icon={<Text accessible={false} className="text-on-primary">＋</Text>} />
  ),
};
