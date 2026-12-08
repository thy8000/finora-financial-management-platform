import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { FinoraLogo } from "@/components/shared/finora-logo";

describe("FinoraLogo", () => {
  it("renderiza a marca", () => {
    render(<FinoraLogo />);

    expect(screen.getByText("Finora")).toBeInTheDocument();
  });
});
