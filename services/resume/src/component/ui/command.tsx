import { Dialog } from '@cjournois/ui-components';
import { Command as CommandPrimitive } from 'cmdk';
import { Search } from 'lucide-react';
import type { ComponentRef } from 'react';
import * as React from 'react';
import { cn } from '@/util/utils';

const commandPanelClass =
	'flex h-full w-full flex-col overflow-hidden rounded-[1.25rem] border border-black/[0.08] bg-[hsl(var(--background)/0.78)] text-foreground shadow-[0_8px_40px_-12px_rgba(0,0,0,0.12),0_2px_8px_-4px_rgba(0,0,0,0.06),inset_0_1px_0_0_rgba(255,255,255,0.55)] backdrop-blur-2xl supports-[backdrop-filter]:bg-[hsl(var(--background)/0.65)] dark:border-white/[0.08] dark:bg-[hsl(var(--background)/0.55)] dark:shadow-[0_12px_48px_-8px_rgba(0,0,0,0.45),inset_0_1px_0_0_rgba(255,255,255,0.06)]';

const groupHeadingClass =
	'[&_[cmdk-group-heading]]:px-4 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:pl-5 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.14em] [&_[cmdk-group-heading]]:text-muted-foreground/90 [&_[cmdk-group-heading]]:sm:px-5';

// The palette is a spotlight panel, not a titled dialog: the shared Dialog's own frame, padding and
// header are neutralised so only the `cmdk` panel shows, and the header still carries the title Base
// UI needs for the accessible name.
const paletteDialogClass =
	'w-[min(32rem,calc(100vw-2rem))] max-w-lg border-0 bg-transparent p-0 shadow-none [&>div]:overflow-visible [&>div]:p-0 [&>header]:hidden';

interface CommandDialogProps {
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	/** The dialog's accessible name. `cmdk`'s own `label` names the listbox, not the dialog. */
	readonly label: string;
	readonly children?: React.ReactNode;
}

const CommandDialog = ({ children, label, open, onOpenChange }: CommandDialogProps) => (
	<Dialog
		hideClose
		className={paletteDialogClass}
		open={open}
		title={label}
		onClose={() => {
			onOpenChange(false);
		}}
	>
		<CommandPrimitive
			loop
			className={cn(commandPanelClass, groupHeadingClass, '[&_[cmdk-item]]:px-4 [&_[cmdk-item]]:py-2.5')}
			label={label}
		>
			{children}
		</CommandPrimitive>
	</Dialog>
);

interface CommandInputProps extends React.ComponentPropsWithoutRef<typeof CommandPrimitive.Input> {
	readonly className?: string;
}

const CommandInput = React.forwardRef<ComponentRef<typeof CommandPrimitive.Input>, CommandInputProps>(
	({ className, ...props }, ref) => (
		<div
			className={cn(
				'flex min-w-0 flex-1 items-center rounded-full border border-black/[0.07] bg-muted/25 px-3 py-2 shadow-[inset_0_1px_1px_rgba(255,255,255,0.65)] backdrop-blur-sm dark:border-white/[0.1] dark:bg-white/[0.06] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.04)]',
			)}
		>
			<Search className="mr-2.5 h-[18px] w-[18px] shrink-0 text-muted-foreground/80" strokeWidth={2} />

			<CommandPrimitive.Input
				ref={ref}
				className={cn(
					'flex h-9 min-w-0 flex-1 bg-transparent text-[15px] leading-tight text-foreground outline-none placeholder:text-muted-foreground/65 disabled:cursor-not-allowed disabled:opacity-50',
					className,
				)}
				{...props}
			/>
		</div>
	),
);

CommandInput.displayName = 'CommandInput';

const CommandList = React.forwardRef<
	ComponentRef<typeof CommandPrimitive.List>,
	React.ComponentPropsWithoutRef<typeof CommandPrimitive.List>
>(({ className, ...props }, ref) => (
	<CommandPrimitive.List
		ref={ref}
		className={cn(
			'max-h-[340px] overflow-y-auto overflow-x-hidden px-2 pb-3 pt-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:px-3 [&::-webkit-scrollbar]:hidden',
			className,
		)}
		label="Suggestions"
		{...props}
	/>
));

CommandList.displayName = 'CommandList';

const CommandEmpty = React.forwardRef<
	ComponentRef<typeof CommandPrimitive.Empty>,
	React.ComponentPropsWithoutRef<typeof CommandPrimitive.Empty>
>(({ className, ...props }, ref) => (
	<CommandPrimitive.Empty
		ref={ref}
		className={cn('px-4 py-8 text-center text-sm text-muted-foreground', className)}
		{...props}
	/>
));

CommandEmpty.displayName = 'CommandEmpty';

interface CommandGroupProps extends React.ComponentPropsWithoutRef<typeof CommandPrimitive.Group> {
	readonly heading?: string;
}

const CommandGroup = React.forwardRef<ComponentRef<typeof CommandPrimitive.Group>, CommandGroupProps>(
	({ className, ...props }, ref) => (
		<CommandPrimitive.Group ref={ref} className={cn('overflow-hidden py-1 text-foreground', className)} {...props} />
	),
);

CommandGroup.displayName = 'CommandGroup';

const CommandItem = React.forwardRef<
	ComponentRef<typeof CommandPrimitive.Item>,
	React.ComponentPropsWithoutRef<typeof CommandPrimitive.Item>
>(({ className, ...props }, ref) => (
	<CommandPrimitive.Item
		ref={ref}
		className={cn(
			'relative flex w-full cursor-pointer select-none items-center rounded-[0.65rem] text-[15px] font-normal text-foreground/92 outline-none transition-[background,color] duration-150 hover:bg-black/[0.045] active:bg-black/[0.07] aria-selected:bg-black/[0.07] data-[selected=true]:bg-black/[0.07] dark:hover:bg-white/[0.06] dark:active:bg-white/[0.09] dark:aria-selected:bg-white/[0.09] dark:data-[selected=true]:bg-white/[0.09] data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50',
			className,
		)}
		{...props}
	/>
));

CommandItem.displayName = 'CommandItem';

export { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList };
