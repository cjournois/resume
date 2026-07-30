import { X } from 'lucide-react';
import * as React from 'react';

import { cn } from '@/util/utils';

interface DialogContextType {
	readonly open: boolean;
	readonly setOpen: (open: boolean) => void;
}

const DialogContext = React.createContext<DialogContextType | null>(null);

function useDialogContext(): DialogContextType | null {
	return React.useContext(DialogContext);
}

interface DialogProps {
	readonly open?: boolean;
	readonly onOpenChange?: (open: boolean) => void;
	readonly children?: React.ReactNode;
}

const Dialog = ({ open = false, onOpenChange, children }: DialogProps) => {
	return (
		<DialogContext.Provider
			value={{
				open,
				setOpen: (nextOpen) => {
					onOpenChange?.(nextOpen);
				},
			}}
		>
			{children}
		</DialogContext.Provider>
	);
};

interface DialogContentProps extends React.HTMLAttributes<HTMLDivElement> {
	readonly hideClose?: boolean;
}

const DialogContent = React.forwardRef<HTMLDivElement, DialogContentProps>(
	({ className, children, hideClose = false, ...props }, ref) => {
		const context = React.useContext(DialogContext);
		const setOpen = context?.setOpen;
		const isOpen = context?.open ?? false;

		// Escape, because this dialog is hand-rolled rather than a library one and nothing else
		// provides it. Bound to the document: focus starts inside but can be moved out.
		React.useEffect(() => {
			if (!isOpen || !setOpen) {
				return undefined;
			}
			const onKey = (e: KeyboardEvent) => {
				if (e.key === 'Escape') {
					setOpen(false);
				}
			};
			document.addEventListener('keydown', onKey);
			return () => {
				document.removeEventListener('keydown', onKey);
			};
		}, [isOpen, setOpen]);

		if (!context?.open) {
			return null;
		}

		return (
			<div className="fixed inset-0 z-50 print:hidden">
				<div
					aria-hidden="true"
					className="fixed inset-0 bg-black/25 backdrop-blur-[2px] transition-[backdrop-filter]"
					onClick={() => {
						context.setOpen(false);
					}}
				/>
				<div
					ref={ref}
					className={cn(
						'fixed left-1/2 top-1/2 z-50 grid w-[min(32rem,calc(100vw-2rem))] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 border bg-background p-6 shadow-lg sm:rounded-lg',
						className,
					)}
					aria-modal="true"
					role="dialog"
					{...props}
				>
					{children}
					{hideClose ? null : (
						<button
							aria-label="Close"
							className="absolute right-3 top-3 rounded-full p-1.5 text-foreground/50 opacity-90 transition-colors hover:bg-black/[0.06] hover:text-foreground"
							type="button"
							onClick={() => {
								context.setOpen(false);
							}}
						>
							<X className="h-4 w-4" />
						</button>
					)}
				</div>
			</div>
		);
	},
);
DialogContent.displayName = 'DialogContent';

const DialogCloseButton = ({
	ariaLabel = 'Close',
	className,
}: {
	readonly ariaLabel?: string;
	readonly className?: string;
}) => {
	const context = useDialogContext();
	if (!context) {
		return null;
	}

	return (
		<button
			aria-label={ariaLabel}
			className={cn(
				'shrink-0 rounded-full p-2 text-foreground/45 transition-colors hover:bg-black/[0.07] hover:text-foreground dark:hover:bg-white/[0.08]',
				className,
			)}
			type="button"
			onClick={() => {
				context.setOpen(false);
			}}
		>
			<X className="size-4" />
		</button>
	);
};

export { Dialog, DialogCloseButton, DialogContent };
