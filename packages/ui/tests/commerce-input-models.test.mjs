import assert from "node:assert/strict";
import test from "node:test";
import { decimalCurrencyCodec, isCurrencyMinorUnits } from "../src/components/forms/currency-input-model.ts";
import { normalizeOtpCode } from "../src/components/forms/otp-input-model.ts";

test("currency round-trips exact large and fractional-zero values without a Number conversion",()=>{
  for(const fractionDigits of [0,2,3,20]){
    const codec=decimalCurrencyCodec({fractionDigits,decimalSeparator:","});
    for(const amount of [null,"0","1","-1","900719925474099312345678","-900719925474099312345678"]){
      assert.equal(codec.parse(codec.format(amount)),amount);
    }
  }
});

test("currency parsing rejects grouping, exponents, precision loss and ambiguous drafts",()=>{
  const codec=decimalCurrencyCodec({fractionDigits:2,decimalSeparator:","});
  for(const bad of ["1.001,01","2,333","1e9","+2",",","-","--2","1,2,3"]){
    assert.equal(codec.parse(bad),undefined,bad);
  }
  assert.equal(codec.parse(" \t"),null);
  assert.equal(codec.parse("002,3"),"230");
  assert.equal(codec.parse("-,1"),"-10");
  assert.equal(codec.parse("-0,00"),"0");
  assert.equal(decimalCurrencyCodec({fractionDigits:0}).parse("1."),undefined);
  assert.equal(isCurrencyMinorUnits("01"),false);
  assert.equal(isCurrencyMinorUnits("-0"),false);
  assert.throws(()=>decimalCurrencyCodec({fractionDigits:2,decimalSeparator:"+"}),RangeError);
  assert.throws(()=>decimalCurrencyCodec({fractionDigits:1.2}),RangeError);
});

test("OTP keeps zero prefixes, limits normalized digits, and handles formatted or full-width paste",()=>{
  assert.equal(normalizeOtpCode("０１-２ 34\n56",6),"012345");
  assert.equal(normalizeOtpCode("A0B9",6),"09");
  assert.equal(normalizeOtpCode("not a code",6),"");
  assert.throws(()=>normalizeOtpCode("",0),RangeError);
});
