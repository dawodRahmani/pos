import type { SVGAttributes } from 'react';

export default function AppLogoIcon({
    size = 'md',
    ...props
}: SVGAttributes<SVGElement> & { size?: 'sm' | 'md' | 'lg' }) {
    const dimensions = {
        sm: 'h-8 w-8',
        md: 'h-10 w-10',
        lg: 'h-20 w-20',
    };

    return (
        <svg
            {...props}
            viewBox="0 0 200 200"
            xmlns="http://www.w3.org/2000/svg"
            className={`${dimensions[size]} ${props.className || ''}`}
        >
            <defs>
                <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#34d399" />
                    <stop offset="100%" stopColor="#059669" />
                </linearGradient>
            </defs>

            {/* Outer rounded square */}
            <rect
                x="8"
                y="8"
                width="184"
                height="184"
                rx="48"
                fill="url(#logoGrad)"
            />

            {/* Wrench glyph (scaled/translated lucide "wrench" path) */}
            <g
                transform="translate(50 50) scale(4.17)"
                fill="none"
                stroke="white"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
            </g>
        </svg>
    );
}
