/** The fixed pages of the for-sale side: titles, and the questions of the help page. Copy only, no figures of ours. */
export const PLACE_AD = {
  title: "Sell a Carnival Ride: Place a Free Ad",
  description: "Sell a used or new carnival ride, game, food trailer or show equipment. The ad is free, and buyers answer questions about budget and timing before they reach you.",
};
export const FINANCING = {
  title: "How to Finance a Used Carnival Ride",
  description: "The ways people pay for used carnival rides and food trailers: equipment loans, seller financing, leases and SBA loans, and what a lender will ask you for.",
};
export const HELP = {
  title: "Buying and Selling Carnival Equipment: Questions and Answers",
  description: "How to reach a seller, why some ads have no price, how to check a used ride, what a move costs, and how to place or take down an ad.",
};

export const FINANCE_WAYS: { name: string; what: string; good: string; watch: string }[] = [
  { name: "Equipment loan", what: "A bank or an equipment lender pays the seller and you pay them back monthly. The equipment itself is the security.", good: "You own it from the first day.", watch: "Many lenders don’t like old equipment or rides they can’t easily resell. Expect to put money down." },
  { name: "Seller financing", what: "You pay the seller part now and the rest over one or more seasons.", good: "Common between show people, and nobody asks for bank papers.", watch: "Put it in writing: the price, the dates, who insures it, who holds the title and what happens if a payment is late." },
  { name: "Lease or rent-to-own", what: "You pay to use it and can buy it at the end.", good: "Less money at the start, and you learn whether it earns.", watch: "Add up every payment. It usually costs more than buying." },
  { name: "SBA loan", what: "A bank lends the money and the U.S. Small Business Administration backs part of it. Its microloans go up to $50,000 through local nonprofit lenders.", good: "Longer time to pay, and some lenders work with new businesses.", watch: "It takes paperwork and weeks, sometimes months. Start before you find the ride." },
];
export const LENDERS_ASK = [
  "The ad, the serial number, photos and the asking price.",
  "A recent inspection report, or a date for a new one.",
  "Proof the seller owns it and nobody has a claim on it.",
  "How long you’ve been in business, or a short plan if you’re starting.",
  "Your credit history and the last two or three years of tax returns.",
  "A quote for liability insurance on that exact ride.",
  "Where it will work: booked dates or contracts help more than anything.",
];

export const HELP_QUESTIONS: { q: string; a: string }[] = [
  { q: "Who is selling these rides?", a: "Not us. Most ads are on other websites. We list the name, price and date, explain what the thing is and send you to the ad itself. Some ads are placed here by their sellers, and those say so." },
  { q: "How do I reach the seller?", a: "Open the ad’s page and press “See the ad and the seller”. The contact is on that website; some ask you to make a free account first. For an ad placed on this site, fill in the form on its page and your answers go straight to the seller." },
  { q: "Why does an ad say “Ask the seller”?", a: "The seller didn’t give a price, or typed one that isn’t real, like $1 or $1,234. Look at what others ask for the same kind of thing before you call." },
  { q: "What does “Current value” mean?", a: "It’s what the middle half of the other ads for the same kind of thing ask today. They’re asking prices, not what anything sold for, so treat it as a place to start talking." },
  { q: "What do the badges mean?", a: "They come from counting ads. “Worth a call” means most others ask more. “Not the best deal” means most others ask less. “There’s more out there” means we list plenty of the same kind. “Been here a while” means it was advertised a year ago or longer. None of them says anything about condition." },
  { q: "How do I check a used ride before I buy it?", a: "See it set up and running, read the serial number off the plate, ask the maker about safety bulletins and pay an independent, certified ride inspector to look at it. Call your state’s ride inspection office and an insurance agent before you pay. Every ad’s page has a list for that kind of ride." },
  { q: "What does it cost to move one?", a: "Get a freight quote before you agree on a price. A ride on its own trailer needs a truck and permits. A park model needs a crane, several trucks and people who know how to take it apart, and that can cost as much as the ride." },
  { q: "How do I avoid being cheated?", a: "Don’t send a deposit for something nobody has seen in person. Check that the seller’s name matches the title or bill of sale, meet at the equipment, and be careful with a price far below the others, a seller who can’t do a video call, and anyone who wants gift cards, crypto or a wire to another name." },
  { q: "What does it cost to place an ad?", a: "Nothing. A person looks at every ad first, and we email you when it’s up. It stays up for six months or until you take it down." },
  { q: "Do buyers see my phone number?", a: "No. They fill in what they can spend, when they want to buy and how they’ll pay, and you get that by email with their name and number. You decide who to call." },
  { q: "How do I take my ad down or change it?", a: "Use the private link in the email we sent when you placed it. To change something, reply to that email." },
  { q: "My ad on another website shows up here. Can you take it off?", a: "Yes. Email us the link and we’ll remove it." },
];
