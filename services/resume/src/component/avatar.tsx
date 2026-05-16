'use client';

import * as React from 'react';
import { cn } from '@/util/utils';

interface OptimizedAvatarProps {
  readonly src: string;
  readonly alt: string;
  readonly fallback: string;
  readonly className?: string;
}

export const Avatar = ({
	src,
	alt,
	fallback,
	className,
}: OptimizedAvatarProps) => {
	const [error, setError] = React.useState(false);

	return (
		<div
			className={cn(
				'relative flex shrink-0 overflow-hidden rounded-xl bg-muted',
				className,
			)}
		>
			{!error && src ? (
				<img
					alt={alt}
					className="aspect-square h-full w-full object-cover"
					height={112}
					loading="eager"
					src={src}
					width={112}
					onError={() => { setError(true); }}
				/>
			) : (
				<div className="flex h-full w-full items-center justify-center text-lg font-semibold">
					{fallback}
				</div>
			)}
		</div>
	);
};
