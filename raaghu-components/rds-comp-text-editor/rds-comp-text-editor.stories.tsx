import RdsCompTextEditor from "./rds-comp-text-editor";
import { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

const meta: Meta = {
    title: 'Components/Text Editor',
    component: RdsCompTextEditor,
    parameters: {
            status: { type: 'stable' },
        layout: 'padded',
    },
    tags: ['autodocs', 'stable'],
    argTypes: {
        className: { control: 'text', description: 'CSS class applied to the text editor root.', table: { disable: true } },
        sx: { control: 'object', description: 'MUI system styles applied to the text editor root.', table: { disable: true } },
        ref: { control: false, description: 'React ref to the text editor root; assign it in code.' },
        state: { table: { disable: true } },
        disabled: { control: 'boolean', description: 'Disables the editor.' },
        selected: { control: 'boolean', description: 'Applies the selected style.' },
        error: { control: 'boolean', description: 'Applies the error style.' },
        active: { control: 'boolean', description: 'Applies the active style.' },
        showTitle: { control: 'boolean', description: 'Shows the label above the editor.' },
        label: { control: 'text', description: 'Label shown above the editor when `showTitle` is true.' },
        required: { control: 'boolean', description: 'Marks the field as required.' },
        rows: { control: 'number', description: 'Number of visible text rows used to size the editor.' },
        resizable: { control: 'boolean', description: 'Whether the editor can be resized by the user.' },
        placeholder: { control: 'text', description: 'Placeholder text shown when the editor is empty.' },
        onChange: { description: 'Called with the sanitized HTML value whenever the editor content changes.' },
        onChange: { table: { disable: true } },
        state: {
            options: [
                "Default"   ,
                "Active"  ,
                "Selected",
                "Disabled" ,
                "Error"   
            ],
            control: { type: "select" },
            description: "State of the text editor",
        },
    },
} satisfies Meta<typeof RdsCompTextEditor>;

export default meta;
type Story = StoryObj<typeof RdsCompTextEditor>;

export const Default: Story = {
    args: {
        disabled: false,
        selected: false,
        error: false,
        active: false,
        showTitle: true,
        label:"Label",
        required: false,
        rows:6,
        resizable:false,
        placeholder:"Enter Description",
        onChange: fn(),
    },
    play: async ({ canvasElement, args }) => {
        const canvas = within(canvasElement);
        const editable = await waitFor(() => {
            const node = canvasElement.querySelector('[contenteditable="true"]');
            expect(node).toBeTruthy();
            return node as HTMLElement;
        });

        await userEvent.click(editable);
        await userEvent.type(editable, 'Hello React 19');

        await userEvent.click(canvas.getByRole('button', { name: 'Bold' }));

        await waitFor(() => {
            expect(args.onChange).toHaveBeenCalled();
            const html = (args.onChange as ReturnType<typeof fn>).mock.calls.at(-1)?.[0] as string;
            expect(html).toMatch(/Hello React 19/i);
        });

        await userEvent.click(canvas.getByRole('button', { name: 'Bold' }));
    },
} satisfies Story;
Default.parameters = { controls: { include: ['disabled', 'selected', 'error', 'active', 'showTitle', 'label', 'required','rows','resizable','placeholder','onChange','className','sx','ref'] } };
Default.parameters = { controls: { include: ['state', 'showTitle', 'label', 'required', 'rows', 'resizable', 'placeholder'] } };
