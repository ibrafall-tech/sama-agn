import { afterEach, describe, expect, it } from "vitest";
import { cleChef, cleValide } from "@/lib/chef";

const avant = process.env.CHEF_CLE;
afterEach(() => {
  if (avant === undefined) delete process.env.CHEF_CLE;
  else process.env.CHEF_CLE = avant;
});

describe("clé du chef", () => {
  it("accepte la bonne clé", () => {
    process.env.CHEF_CLE = "s3cret-du-chef";
    expect(cleValide("s3cret-du-chef")).toBe(true);
  });

  it("ne tient pas compte des majuscules ni des espaces autour", () => {
    process.env.CHEF_CLE = "Baobab-77";
    expect(cleValide("baobab-77")).toBe(true);
    expect(cleValide("  BAOBAB-77 ")).toBe(true);
    expect(cleValide("baobab-78")).toBe(false);
  });

  it("accepte un mot court de 5 caractères", () => {
    process.env.CHEF_CLE = "Mafe5";
    expect(cleValide("mafe5")).toBe(true);
    expect(cleValide("mafe6")).toBe(false);
  });

  it("refuse une mauvaise clé, vide ou absente", () => {
    process.env.CHEF_CLE = "s3cret-du-chef";
    for (const c of ["s3cret-du-che", "s3cret-du-chef!", "", null, undefined, 123]) expect(cleValide(c)).toBe(false);
  });

  it("refuse tout si CHEF_CLE manque ou fait moins de 5 caractères", () => {
    delete process.env.CHEF_CLE;
    expect(cleChef()).toBeNull();
    expect(cleValide("")).toBe(false);
    process.env.CHEF_CLE = "abcd";
    expect(cleChef()).toBeNull();
    expect(cleValide("abcd")).toBe(false);
  });
});
