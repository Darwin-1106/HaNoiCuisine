// Sign-in and sign-up checks mirroring the API limits, plus Vietnamese messages for the API's field errors
export type LoginValues = { email: string; password: string };
export type RegisterValues = LoginValues & { name: string };
export type FieldErrors<K extends string> = Partial<Record<K, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const EMAIL_MAX = 200;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const NAME_MAX = 100;

function emailError(value: string): string | undefined {
    const email = value.trim();
    if (!email) {
        return 'Vui lòng nhập email.';
    }
    if (email.length > EMAIL_MAX) {
        return `Email tối đa ${EMAIL_MAX} ký tự.`;
    }
    if (!EMAIL_PATTERN.test(email)) {
        return 'Email chưa đúng định dạng, ví dụ ban@vidu.com.';
    }
    return undefined;
}

function compact<K extends string>(errors: Record<K, string | undefined>): FieldErrors<K> {
    return Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as FieldErrors<K>;
}

export function validateLogin(values: LoginValues): FieldErrors<keyof LoginValues> {
    let password: string | undefined;
    if (!values.password) {
        password = 'Vui lòng nhập mật khẩu.';
    } else if (values.password.length > PASSWORD_MAX) {
        password = `Mật khẩu tối đa ${PASSWORD_MAX} ký tự.`;
    }
    return compact({ email: emailError(values.email), password });
}

export function validateRegister(values: RegisterValues): FieldErrors<keyof RegisterValues> {
    const name = values.name.trim();
    let nameError: string | undefined;
    if (!name) {
        nameError = 'Vui lòng nhập tên hiển thị.';
    } else if (name.length > NAME_MAX) {
        nameError = `Tên hiển thị tối đa ${NAME_MAX} ký tự.`;
    }
    let password: string | undefined;
    if (!values.password) {
        password = 'Vui lòng nhập mật khẩu.';
    } else if (values.password.length < PASSWORD_MIN) {
        password = `Mật khẩu cần ít nhất ${PASSWORD_MIN} ký tự.`;
    } else if (values.password.length > PASSWORD_MAX) {
        password = `Mật khẩu tối đa ${PASSWORD_MAX} ký tự.`;
    }
    return compact({ name: nameError, email: emailError(values.email), password });
}

const SERVER_FIELD_MESSAGES: Record<string, string> = {
    name: `Tên hiển thị cần từ 1 đến ${NAME_MAX} ký tự.`,
    email: `Email chưa hợp lệ (tối đa ${EMAIL_MAX} ký tự).`,
};

export function mapServerFieldErrors<K extends string>(
    fieldErrors: Record<string, string[]>,
    fields: readonly K[],
    passwordMessage: string,
): FieldErrors<K> {
    const result: FieldErrors<K> = {};
    for (const field of fields) {
        if (fieldErrors[field]?.length) {
            result[field] =
                field === 'password' ? passwordMessage : (SERVER_FIELD_MESSAGES[field] ?? 'Giá trị chưa hợp lệ.');
        }
    }
    return result;
}
