export function parseTripPeopleLimit(limit: string) {
  const parsed = Number.parseInt(limit.match(/\d+/)?.[0] ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function getTripMateStatus(input: {
  isRecruiting: boolean;
  tripPeopleLimit: string;
  tripMateRequests: { status: string }[];
}) {
  const acceptedCount = input.tripMateRequests.filter((request) => request.status === "accepted").length;
  const peopleLimit = parseTripPeopleLimit(input.tripPeopleLimit);
  const isFull = Boolean(input.isRecruiting && peopleLimit && acceptedCount >= peopleLimit);

  return {
    acceptedCount,
    peopleLimit,
    isFull
  };
}
