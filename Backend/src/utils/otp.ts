export const generateOtp = (length = 6): string => {
  return Math.floor(100000 + Math.random() * 900000).toString().slice(0, length);
};

export const getOtpExpiry = (seconds: number): Date => {
  return new Date(Date.now() + seconds * 1000);
};
