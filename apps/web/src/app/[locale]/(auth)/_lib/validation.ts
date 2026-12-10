// Sign-in and sign-up checks mirroring the API limits; errors are message keys of the auth.validation catalogue
export type LoginValues = { email: string; password: string };
export type RegisterValues = LoginValues & { name: string };

export type ValidationKey =
    | 'emailRequired'
    | 'emailTooLong'
    | 'emailFormat'
    | 'emailInvalid'
    | 'emailRegistered'
    | 'passwordRequired'
    | 'passwordTooShort'
    | 'passwordTooLong'
    | 'passwordInvalid'
    | 'passwordRange'
    | 'nameRequired'
    | 'nameTooLong'
    | 'nameInvalid'
    | 'invalid';

export type FieldErrors<K extends string> = Partial<Record<K, ValidationKey>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const EMAIL_MAX = 200;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const NAME_MAX = 100;

export const LIMITS = {
    emailMax: EMAIL_MAX,
    passwordMin: PASSWORD_MIN,
    passwordMax: PASSWORD_MAX,
    nameMax: NAME_MAX,
};

function emailError(value: string): ValidationKey | undefined {
    const email = value.trim();
    if (!email) {
        return 'emailRequired';
    }
    if (email.length > EMAIL_MAX) {
        return 'emailTooLong';
    }
    if (!EMAIL_PATTERN.test(email)) {
        return 'emailFormat';
    }
    return undefined;
}

function compact<K extends string>(errors: Record<K, ValidationKey | undefined>): FieldErrors<K> {
    return Object.fromEntries(Object.entries(errors).filter(([, key]) => key)) as FieldErrors<K>;
}

export function validateLogin(values: LoginValues): FieldErrors<keyof LoginValues> {
    let password: ValidationKey | undefined;
    if (!values.password) {
        password = 'passwordRequired';
    } else if (values.password.length > PASSWORD_MAX) {
        password = 'passwordTooLong';
    }
    return compact({ email: emailError(values.email), password });
}

export function validateRegister(values: RegisterValues): FieldErrors<keyof RegisterValues> {
    const name = values.name.trim();
    let nameError: ValidationKey | undefined;
    if (!name) {
        nameError = 'nameRequired';
    } else if (name.length > NAME_MAX) {
        nameError = 'nameTooLong';
    }
    let password: ValidationKey | undefined;
    if (!values.password) {
        password = 'passwordRequired';
    } else if (values.password.length < PASSWORD_MIN) {
        password = 'passwordTooShort';
    } else if (values.password.length > PASSWORD_MAX) {
        password = 'passwordTooLong';
    }
    return compact({ name: nameError, email: emailError(values.email), password });
}

const SERVER_FIELD_KEYS: Record<string, ValidationKey> = {
    name: 'nameInvalid',
    email: 'emailInvalid',
};

export function mapServerFieldErrors<K extends string>(
    fieldErrors: Record<string, string[]>,
    fields: readonly K[],
    passwordKey: ValidationKey,
): FieldErrors<K> {
    const result: FieldErrors<K> = {};
    for (const field of fields) {
        if (fieldErrors[field]?.length) {
            result[field] = field === 'password' ? passwordKey : (SERVER_FIELD_KEYS[field] ?? 'invalid');
        }
    }
    return result;
}
