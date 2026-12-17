import { fireEvent, render, screen } from "@testing-library/react";
import AdminPagination from "./AdminPagination";
import AdminSortableHeader from "./AdminSortableHeader";

jest.mock("@/contexts/language-context", () => ({
  useLanguage: () => ({ t: (key: string) => key, language: "en", isRTL: false }),
}));

describe("AdminPagination", () => {
  it("renders nothing for a single page", () => {
    const { container } = render(
      <AdminPagination page={0} totalPages={1} onPageChange={jest.fn()} info="Page 1 of 1" />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("names every control and disables the edges", () => {
    const onPageChange = jest.fn();
    render(
      <AdminPagination page={0} totalPages={9} onPageChange={onPageChange} info="Page 1 of 9" />,
    );

    expect(screen.getByRole("navigation", { name: "admin.pagination.label" })).toBeInTheDocument();
    expect(screen.getByText("Page 1 of 9")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "admin.pagination.first" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "admin.pagination.previous" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");

    fireEvent.click(screen.getByRole("button", { name: "admin.pagination.next" }));
    expect(onPageChange).toHaveBeenLastCalledWith(1);
    fireEvent.click(screen.getByRole("button", { name: "admin.pagination.last" }));
    expect(onPageChange).toHaveBeenLastCalledWith(8);
  });

  it("opens the next page from the top of the list", () => {
    const scrollTo = jest.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<AdminPagination page={0} totalPages={3} onPageChange={jest.fn()} info="" />);

    fireEvent.click(screen.getByRole("button", { name: "2" }));

    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
    scrollTo.mockRestore();
  });

  it("disables next and last on the final page", () => {
    render(<AdminPagination page={8} totalPages={9} onPageChange={jest.fn()} info="" />);
    expect(screen.getByRole("button", { name: "admin.pagination.next" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "admin.pagination.last" })).toBeDisabled();
  });
});

describe("AdminSortableHeader", () => {
  const renderHeader = (active: boolean, direction: "asc" | "desc", onSort = jest.fn()) =>
    render(
      <table>
        <thead>
          <tr>
            <AdminSortableHeader label="Name" active={active} direction={direction} onSort={onSort} />
          </tr>
        </thead>
      </table>,
    );

  it("announces its sort state", () => {
    const { unmount } = renderHeader(false, "asc");
    expect(screen.getByRole("columnheader")).toHaveAttribute("aria-sort", "none");
    unmount();

    const asc = renderHeader(true, "asc");
    expect(screen.getByRole("columnheader")).toHaveAttribute("aria-sort", "ascending");
    asc.unmount();

    renderHeader(true, "desc");
    expect(screen.getByRole("columnheader")).toHaveAttribute("aria-sort", "descending");
  });

  it("sorts from the mouse and from Enter or Space only", () => {
    const onSort = jest.fn();
    renderHeader(false, "asc", onSort);
    const header = screen.getByRole("columnheader");

    fireEvent.click(header);
    fireEvent.keyDown(header, { key: "Enter" });
    fireEvent.keyDown(header, { key: " " });
    expect(onSort).toHaveBeenCalledTimes(3);

    fireEvent.keyDown(header, { key: "a" });
    expect(onSort).toHaveBeenCalledTimes(3);
  });
});
