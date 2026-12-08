// Field kit tests: labels and required markers, error and hint wiring via aria-describedby, switch and checkbox roles
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CheckboxField, NumberField, SelectField, TextArea, TextField, Toggle } from '../fields';

describe('TextField', () => {
    it('labels the input, marks it required and describes it with its hint', () => {
        render(<TextField label="Tên quán" name="name" required hint="Tối đa 200 ký tự." defaultValue="" />);

        const input = screen.getByRole('textbox', { name: 'Tên quán' });
        expect(input).toBeRequired();
        expect(input).toHaveAttribute('name', 'name');
        expect(input).toHaveAccessibleDescription('Tối đa 200 ký tự.');
        expect(input).not.toHaveAttribute('aria-invalid');
    });

    it('shows the error under the input, wires it first in aria-describedby and marks it invalid', () => {
        render(<TextField label="Slug" name="slug" error="Slug đã được sử dụng" hint="Chữ thường." />);

        const input = screen.getByRole('textbox', { name: 'Slug' });
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(input).toHaveAccessibleDescription('Slug đã được sử dụng Chữ thường.');
        expect(screen.getByText('Slug đã được sử dụng')).toBeInTheDocument();
    });
});

describe('NumberField', () => {
    it('renders a text input with the numeric keyboard, so typos reach validation', () => {
        render(<NumberField label="Giá thấp nhất (đ)" name="priceMin" min={0} error="Nhập số nguyên." />);

        const input = screen.getByRole('textbox', { name: 'Giá thấp nhất (đ)' });
        expect(input).toHaveAttribute('type', 'text');
        expect(input).toHaveAttribute('inputmode', 'numeric');
        expect(input).toHaveAccessibleDescription('Nhập số nguyên.');
    });
});

describe('TextArea', () => {
    it('wires the error and shows a live character count', async () => {
        function Controlled() {
            const [value, setValue] = useState('');
            return (
                <TextArea
                    label="Mô tả"
                    name="description"
                    maxLength={5000}
                    showCount
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    error="Tối đa 5000 ký tự."
                />
            );
        }
        const user = userEvent.setup();
        render(<Controlled />);

        const textarea = screen.getByRole('textbox', { name: 'Mô tả' });
        expect(textarea).toHaveAccessibleDescription('Tối đa 5000 ký tự.');
        await user.type(textarea, 'Phở');
        expect(screen.getByText('3 / 5.000 ký tự')).toBeInTheDocument();
    });
});

describe('SelectField', () => {
    it('renders a labelled select with a placeholder option and the error', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(
            <SelectField
                label="Quận"
                name="districtId"
                required
                placeholder="— Chọn quận —"
                options={[
                    { value: '1', label: 'Hoàn Kiếm' },
                    { value: '2', label: 'Hai Bà Trưng' },
                ]}
                defaultValue=""
                onChange={onChange}
                error="Chọn quận."
            />,
        );

        const select = screen.getByRole('combobox', { name: 'Quận' });
        expect(select).toBeRequired();
        expect(select).toHaveAccessibleDescription('Chọn quận.');
        expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
            '— Chọn quận —',
            'Hoàn Kiếm',
            'Hai Bà Trưng',
        ]);
        await user.selectOptions(select, '2');
        expect(onChange).toHaveBeenCalled();
        expect(select).toHaveValue('2');
    });
});

describe('Toggle', () => {
    it('is a labelled switch reflecting checked state and toggling on click and keyboard', async () => {
        function Controlled() {
            const [on, setOn] = useState(false);
            return <Toggle label="Hiển thị công khai" description="Tắt để ẩn" checked={on} onChange={setOn} />;
        }
        const user = userEvent.setup();
        render(<Controlled />);

        const toggle = screen.getByRole('switch', { name: 'Hiển thị công khai' });
        expect(toggle).toHaveAttribute('aria-checked', 'false');
        expect(toggle).toHaveAccessibleDescription('Tắt để ẩn');
        await user.click(toggle);
        expect(toggle).toHaveAttribute('aria-checked', 'true');
        toggle.focus();
        await user.keyboard(' ');
        expect(toggle).toHaveAttribute('aria-checked', 'false');
    });

    it('is disabled and busy while pending', async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();
        render(<Toggle label="Xuất bản" hideLabel checked onChange={onChange} pending />);

        const toggle = screen.getByRole('switch', { name: 'Xuất bản' });
        expect(toggle).toBeDisabled();
        expect(toggle).toHaveAttribute('aria-busy', 'true');
        await user.click(toggle);
        expect(onChange).not.toHaveBeenCalled();
    });
});

describe('CheckboxField', () => {
    it('labels the checkbox and wires its error', async () => {
        const user = userEvent.setup();
        render(<CheckboxField label="Món ký tên" name="signature" error="Không lưu được." />);

        const checkbox = screen.getByRole('checkbox', { name: 'Món ký tên' });
        expect(checkbox).toHaveAccessibleDescription('Không lưu được.');
        await user.click(checkbox);
        expect(checkbox).toBeChecked();
    });
});
