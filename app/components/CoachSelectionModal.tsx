"use client";

import { motion, AnimatePresence } from "motion/react";
import Image from "next/image";
import { trackEvent } from "../lib/analytics";
import { BOOKING_URLS } from "../lib/booking";
import { sendBookingClick } from "../lib/ledgeBooking";
import { pricingOffer } from "../lib/ledgeOffers";

interface CoachSelectionModalProps {
    isOpen: boolean;
    onClose: () => void;
    packageName: string;
    packageType: string;
    // Where it was opened from, for Google Analytics. The pricing section unless said otherwise.
    source?: "pricing" | "quiz_offer";
}

const CoachSelectionModal = ({
    isOpen,
    onClose,
    packageName,
    packageType,
    source = "pricing",
}: CoachSelectionModalProps) => {
    const coaches = [
        {
            id: "josh" as const,
            name: "Josh Kujundzic",
            title: 'PGA of Canada Class "A" Professional',
            image: "/joshPhoto.jpg",
            location: "Quilchena Golf & Country Club",
        },
        {
            id: "christine" as const,
            name: "Christine Wong",
            title: 'PGA of Canada Class "A" Professional',
            image: "/christinePhoto.jpg",
            location: "Savage Creek",
        },
    ];

    const handleCoachSelect = (coach: (typeof coaches)[number]) => {
        trackEvent({
            name: "booking_click",
            params: { coach: coach.id, source, package: packageType ? `${packageName} ${packageType}` : packageName },
        });
        sendBookingClick(pricingOffer(packageName, packageType));
        window.open(BOOKING_URLS[coach.id], "_blank");
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                >
                    {/* Modal */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white/10 backdrop-blur-xl rounded-2xl p-5 sm:p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-white/20"
                    >
                        <div className="text-center mb-5 sm:mb-8">
                            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-1 sm:mb-2">
                                Choose Your Coach
                            </h2>
                            <p className="text-emerald-400/80">
                                {packageType ? (
                                    <>
                                        Select a coach for your {packageName}{" "}
                                        {packageType} lesson
                                    </>
                                ) : (
                                    <>Select a coach for your {packageName}</>
                                )}
                            </p>
                        </div>

                        <div className="grid md:grid-cols-2 gap-3 sm:gap-6">
                            {coaches.map((coach, index) => (
                                <motion.div
                                    key={coach.name}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => handleCoachSelect(coach)}
                                    className="bg-white/5 backdrop-blur-sm rounded-xl p-4 sm:p-6 border border-white/10 hover:border-emerald-500/30 cursor-pointer group"
                                >
                                    <div className="text-center">
                                        <div className="relative w-16 h-16 sm:w-24 sm:h-24 mx-auto mb-2 sm:mb-4 rounded-full overflow-hidden">
                                            <Image
                                                src={coach.image}
                                                alt={coach.name}
                                                fill
                                                className="object-cover"
                                            />
                                        </div>
                                        <h3 className="text-lg sm:text-xl font-bold text-white mb-0.5 sm:mb-1">
                                            {coach.name}
                                        </h3>
                                        <p className="text-emerald-400/80 text-sm mb-2 sm:mb-4">
                                            {coach.title}
                                        </p>

                                        <div className="space-y-2">
                                            <div className="flex items-center justify-center gap-2">
                                                <svg
                                                    className="w-4 h-4 text-emerald-400"
                                                    fill="currentColor"
                                                    viewBox="0 0 20 20"
                                                >
                                                    <path
                                                        fillRule="evenodd"
                                                        d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                                                        clipRule="evenodd"
                                                    />
                                                </svg>
                                                <span className="text-white font-medium">
                                                    {coach.location}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="mt-3 pt-3 sm:mt-4 sm:pt-4 border-t border-white/10">
                                            <span className="inline-block bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full text-sm font-medium">
                                                Instant Booking
                                            </span>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        <div className="text-center mt-4 sm:mt-8">
                            <button
                                onClick={onClose}
                                className="text-emerald-400/70 hover:text-emerald-300/80 px-6 py-2 text-sm transition-colors"
                            >
                                Cancel
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default CoachSelectionModal;
