import { Form, Head, usePage } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import AuthLayout from '@/layouts/auth-layout';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
    canRegister: boolean;
};

const inputClass =
    'h-11 rounded-lg border-white/10 bg-[#0a2018] text-white placeholder:text-emerald-100/30 focus-visible:border-emerald-400 focus-visible:ring-emerald-500/25';

export default function Login({ status, canResetPassword }: Props) {
    const { name } = usePage<{ name?: string }>().props;
    const businessName = name || 'account';

    return (
        <AuthLayout
            title="Welcome Back!"
            description={`Sign in to your ${businessName}`}
        >
            <Head title="Sign In" />

            {status && (
                <div className="mb-5 rounded-lg border border-emerald-400/20 bg-emerald-500/10 p-3 text-center text-sm font-medium text-emerald-200">
                    {status}
                </div>
            )}

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-5"
            >
                {({ processing, errors }) => (
                    <div className="grid gap-5">
                        <div className="grid gap-2">
                            <Label
                                htmlFor="email"
                                className="font-medium text-emerald-50"
                            >
                                Email address
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                name="email"
                                required
                                autoFocus
                                tabIndex={1}
                                autoComplete="email"
                                placeholder="you@example.com"
                                dir="ltr"
                                className={inputClass}
                            />
                            <InputError message={errors.email} />
                        </div>

                        <div className="grid gap-2">
                            <div className="flex items-center">
                                <Label
                                    htmlFor="password"
                                    className="font-medium text-emerald-50"
                                >
                                    Password
                                </Label>
                                {canResetPassword && (
                                    <TextLink
                                        href={request()}
                                        className="ms-auto text-xs text-emerald-300/80 hover:text-emerald-200"
                                        tabIndex={5}
                                    >
                                        Forgot password?
                                    </TextLink>
                                )}
                            </div>
                            <PasswordInput
                                id="password"
                                name="password"
                                required
                                tabIndex={2}
                                autoComplete="current-password"
                                placeholder="••••••••"
                                className={inputClass}
                            />
                            <InputError message={errors.password} />
                        </div>

                        <Button
                            type="submit"
                            className="mt-1 h-11 w-full rounded-lg bg-gradient-to-b from-emerald-500 to-emerald-600 text-base font-semibold text-white shadow-lg shadow-emerald-950/40 transition-all hover:from-emerald-600 hover:to-emerald-700"
                            size="lg"
                            tabIndex={3}
                            disabled={processing}
                            data-test="login-button"
                        >
                            {processing && <Spinner />}
                            Sign In
                        </Button>
                    </div>
                )}
            </Form>
        </AuthLayout>
    );
}
