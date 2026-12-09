import Link from "next/link";
import Image from "next/image";
import { LiquidGlassWrapper } from "./LiquidGlassWrapper";

type CardGiftsProps = {
    href: string;
    imageSrc: string;
    imageAlt: string;
    description: string;
    active?: boolean;
};

export function CardGifts({ href, imageSrc, imageAlt, description, active = true }: CardGiftsProps) {
    const isActive = active && href !== "";
    return (
        <LiquidGlassWrapper
            className={`aspect-video w-full rounded-3xl p-6 transition-all duration-500 hover:scale-105
                ${!isActive ? "bg-black/30 pointer-events-none" : "bg-black/70  cursor-pointer"}    
            `}
        >
            {isActive ? (
                <Link
                    href={href}
                    className="flex h-full w-full flex-col items-center justify-center"
                    target="_blank"
                >
                    <div className="flex h-32 w-full items-center justify-center px-8">
                        <Image
                            src={imageSrc}
                            alt={imageAlt}
                            width={500}
                            height={200}
                            sizes="100vw"
                            className="h-auto max-h-full w-full object-contain"
                        />
                    </div>

                    <p className="px-4 pb-2 text-center font-lora text-sm font-light text-primary-light/70">
                        {description}
                    </p>
                </Link>
            ) : (
                <div className="relative flex h-full w-full flex-col items-center justify-center">
                    <h3 className="absolute left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 font-lora text-lg uppercase text-primary opacity-100">
                        Em breve
                    </h3>
                    <div className="flex h-32 w-full items-center justify-center px-8">
                        <Image
                            src={imageSrc}
                            alt={imageAlt}
                            width={500}
                            height={200}
                            sizes="100vw"
                            className="h-auto max-h-full w-full object-contain opacity-30 invert"
                        />
                    </div>

                    <p className="px-4 pb-2 text-center font-lora text-sm font-light text-primary-light/70 opacity-30">
                        {description}
                    </p>
                </div>
            )}
        </LiquidGlassWrapper>
    )
}
