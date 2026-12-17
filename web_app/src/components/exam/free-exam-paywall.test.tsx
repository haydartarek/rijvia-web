import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";

import { FreeExamPaywall } from "./free-exam-paywall";
import { translateMessage } from "@/lib/messages";
import {
  checkoutRequestId,
  createCheckout,
  navigateToCheckout,
  rememberExamCheckoutResume,
  rememberCategoryCheckoutResume,
} from "@/services/paymentService";

let mockLanguage: "en" | "ar" = "en";
let mockIsRTL = false;

jest.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({
    user: { username: "preview-user" },
    isAuthenticated: true,
  }),
}));

jest.mock("@/contexts/language-context", () => ({
  useLanguage: () => ({
    language: mockLanguage,
    isRTL: mockIsRTL,
    t: (
      key: string,
      params?: Record<string, string | number>,
    ) => translateMessage(mockLanguage, key, params),
  }),
}));

jest.mock("@/services/paymentService", () => ({
  PAYMENTS_ENABLED: true,
  checkoutRequestId: jest.fn(),
  createCheckout: jest.fn(),
  forgetCheckoutRequest: jest.fn(),
  navigateToCheckout: jest.fn(),
  rememberExamCheckoutResume: jest.fn(),
  rememberCategoryCheckoutResume: jest.fn(),
}));

jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({
    open,
    children,
  }: {
    open: boolean;
    children: React.ReactNode;
  }) => (open ? <div>{children}</div> : null),

  DialogContent: ({
    children,
    dir,
    className,
  }: {
    children: React.ReactNode;
    dir?: "rtl" | "ltr";
    className?: string;
  }) => (
    <div
      data-testid="dialog-content"
      dir={dir}
      className={className}
    >
      {children}
    </div>
  ),

  DialogHeader: ({
    children,
    className,
  }: {
    children: React.ReactNode;
    className?: string;
  }) => (
    <div
      data-testid="dialog-header"
      className={className}
    >
      {children}
    </div>
  ),

  DialogTitle: ({
    children,
  }: {
    children: React.ReactNode;
  }) => <h2>{children}</h2>,

  DialogDescription: ({
    children,
  }: {
    children: React.ReactNode;
  }) => <p>{children}</p>,
}));

const PURCHASE_ID =
  "1c0c5a1b-9ab6-4f59-a9ac-31a87910fc64";

const CHECKOUT_URL =
  "https://checkout.stripe.com/test-session";

const EURO = "\u20AC";

beforeEach(() => {
  mockLanguage = "en";
  mockIsRTL = false;

  jest.clearAllMocks();

  jest.mocked(checkoutRequestId)
    .mockReturnValue("request-id");

  jest.mocked(createCheckout)
    .mockResolvedValue({
      purchaseId: PURCHASE_ID,
      checkoutUrl: CHECKOUT_URL,
    });
});

test("weekly plan remains selected by default while two-week is recommended", () => {
  render(
    <FreeExamPaywall
      open
      examId={42}
      totalQuestions={50}
      completedQuestions={10}
      onOpenChange={jest.fn()}
    />,
  );

  expect(screen.getByTestId("exam-paywall-RIJVIA_1_WEEK")).toHaveTextContent("Quick review");
  expect(screen.getByTestId("exam-paywall-RIJVIA_2_WEEKS")).toHaveTextContent("Recommended");
  expect(screen.getByTestId("exam-paywall-RIJVIA_4_WEEKS")).toHaveTextContent("Best value");

  // Each plan shows its label exactly once, with no duplicated mobile/desktop badge.
  expect(screen.getAllByText("Recommended")).toHaveLength(1);
  expect(screen.getAllByText("Best value")).toHaveLength(1);
  expect(screen.getAllByText("Quick review")).toHaveLength(1);

  expect(screen.getByTestId("exam-paywall-RIJVIA_2_WEEKS")).toHaveTextContent(`${EURO}6.99`);
  expect(screen.getByTestId("exam-paywall-RIJVIA_1_WEEK")).toHaveTextContent(`${EURO}3.99`);
  expect(screen.getByTestId("exam-paywall-RIJVIA_4_WEEKS")).toHaveTextContent(`${EURO}11.99`);

  expect(
    screen.getByText("A good amount of time for regular practice and review"),
  ).toBeInTheDocument();

  expect(screen.getByTestId("exam-paywall-RIJVIA_1_WEEK")).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByTestId("exam-paywall-RIJVIA_2_WEEKS")).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByTestId("exam-paywall-RIJVIA_4_WEEKS")).toHaveAttribute("aria-pressed", "false");
});

test("only the selected plan is emphasised and the call to action uses the brand primary colour", () => {
  render(
    <FreeExamPaywall
      open
      examId={42}
      totalQuestions={50}
      completedQuestions={10}
      onOpenChange={jest.fn()}
    />,
  );

  const selected = screen.getByTestId("exam-paywall-RIJVIA_1_WEEK");
  const other = screen.getByTestId("exam-paywall-RIJVIA_4_WEEKS");

  expect(selected).toHaveClass("border-primary", "bg-primary/5");
  expect(other).toHaveClass("border-border", "bg-card");
  expect(other).not.toHaveClass("bg-secondary");

  const cta = screen.getByRole("button", {
    name: `Continue from question 11 now ${EURO}3.99`,
  });

  expect(cta.className).not.toMatch(/emerald|green/);
  expect(screen.getByTestId("dialog-content").className).not.toMatch(/emerald|green/);
});

test("the paywall uses the 8-point spacing scale and readable text sizes", () => {
  render(
    <FreeExamPaywall
      open
      examId={42}
      totalQuestions={50}
      completedQuestions={10}
      onOpenChange={jest.fn()}
    />,
  );

  // Content scrolls inside the sheet while the pay bar stays pinned at the bottom.
  expect(screen.getByTestId("dialog-content")).toHaveClass(
    "flex",
    "flex-col",
    "overflow-hidden",
    // phone: full screen sheet
    "h-[100dvh]",
    "max-w-full",
    // tablet / desktop: narrow centred card
    "sm:max-w-[560px]",
    "xl:max-w-[960px]",
    "sm:max-h-[min(860px,calc(100dvh-4rem))]",
    // large screens: two columns
    "lg:grid",
    "lg:grid-cols-2",
    "lg:max-w-4xl",
  );

  expect(screen.getByTestId("dialog-content").innerHTML).not.toMatch(
    /text-\[1[01]px\]|text-\[9px\]/,
  );
});
test("Arabic paywall uses RTL and right-aligned content", () => {
  mockLanguage = "ar";
  mockIsRTL = true;

  render(
    <FreeExamPaywall
      open
      examId={42}
      totalQuestions={50}
      completedQuestions={10}
      onOpenChange={jest.fn()}
    />,
  );

  expect(
    screen.getByTestId("dialog-content"),
  ).toHaveAttribute("dir", "rtl");

  expect(
    screen.getByTestId("dialog-header"),
  ).toHaveClass(
    "text-right",
    "sm:text-right",
  );

  expect(
    screen.getByRole("heading", {
      name: translateMessage(
        "ar",
        "exam.paywall.title",
      ).replace("{number}", "11"),
    }),
  ).toBeVisible();

  expect(
    screen.getByText(
      translateMessage(
        "ar",
        "home.pricing.tagline.RIJVIA_1_WEEK",
      ),
    ),
  ).toBeVisible();
});

test("progress uses the actual completed and total question counts", () => {
  render(
    <FreeExamPaywall
      open
      examId={42}
      totalQuestions={40}
      completedQuestions={8}
      onOpenChange={jest.fn()}
    />,
  );

  expect(
    screen.getByText("8 / 40"),
  ).toBeVisible();

  expect(
    screen.getByRole("progressbar"),
  ).toHaveAttribute(
    "aria-valuenow",
    "8",
  );

  expect(
    screen.getByRole("progressbar"),
  ).toHaveAttribute(
    "aria-valuemax",
    "40",
  );

  expect(
    screen.getByText(
      "32 questions remain to complete this exam.",
    ),
  ).toBeVisible();
});

test("Continue starts weekly checkout and preserves the exact exam resume", async () => {
  render(
    <FreeExamPaywall
      open
      examId={42}
      totalQuestions={50}
      completedQuestions={10}
      onOpenChange={jest.fn()}
    />,
  );

  fireEvent.click(
    screen.getByRole("button", {
      name:
        `Continue from question 11 now ${EURO}3.99`,
    }),
  );

  await waitFor(() =>
    expect(createCheckout).toHaveBeenCalledWith(
      "RIJVIA_1_WEEK",
      "request-id",
      "en",
    ),
  );

  expect(
    checkoutRequestId,
  ).toHaveBeenCalledWith(
    "preview-user",
    "RIJVIA_1_WEEK",
  );

  expect(
    rememberExamCheckoutResume,
  ).toHaveBeenCalledWith(
    42,
    PURCHASE_ID,
  );

  expect(
    navigateToCheckout,
  ).toHaveBeenCalledWith(
    CHECKOUT_URL,
  );
});

test("the learner can change the selected plan", () => {
  render(
    <FreeExamPaywall
      open
      examId={42}
      totalQuestions={50}
      completedQuestions={10}
      onOpenChange={jest.fn()}
    />,
  );

  fireEvent.click(
    screen.getByTestId(
      "exam-paywall-RIJVIA_2_WEEKS",
    ),
  );

  expect(
    screen.getByTestId(
      "exam-paywall-RIJVIA_2_WEEKS",
    ),
  ).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  expect(
    screen.getByTestId(
      "exam-paywall-RIJVIA_1_WEEK",
    ),
  ).toHaveAttribute(
    "aria-pressed",
    "false",
  );

  expect(
    screen.getByRole("button", {
      name:
        `Continue from question 11 now ${EURO}6.99`,
    }),
  ).toBeVisible();
});

test("category checkout uses the same plans and resumes the category instead of a simulated exam", async () => {
  render(<FreeExamPaywall open categoryCode="TH01" totalQuestions={67} completedQuestions={0}
    onOpenChange={jest.fn()} />);
  expect(screen.queryByText(translateMessage("en", "exam.paywall.answers_saved"))).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: `Unlock category exam ${EURO}3.99` }));
  await waitFor(() => expect(rememberCategoryCheckoutResume).toHaveBeenCalledWith("TH01", PURCHASE_ID));
  expect(rememberExamCheckoutResume).not.toHaveBeenCalled();
  expect(navigateToCheckout).toHaveBeenCalledWith(CHECKOUT_URL);
});
