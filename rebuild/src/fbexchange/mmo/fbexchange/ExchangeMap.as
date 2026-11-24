package mmo.fbexchange
{
   /**
    * The panels' buttons: what each takes (奖章 [id, count]), what it brings (clothes once: HAS), the
    * exchange id (SynthesizeExtension 57_8) and what the 57_8 reply brings ([type, id, count] for
    * the MaterialGetPanel). The 2015 table without its 传说 战术卡 (iceBook, pyramidBook, antBook,
    * dinosaurBook: 401–404).
    */
   public class ExchangeMap
   {
      public const ITEM_COUNT_CHECK:Object = {
         "exchangeIcePalace_0": [[250, 2]],
         "exchangeIcePalace_1": [[249, 3]],
         "exchangeIcePalace_2": [[249, 1]],
         "exchangeIcePalace_3": [[249, 2]],
         "mckushite": [[250, 30]],
         "mcyouya": [[249, 20]],
         "exchangePyramid_0": [[252, 2]],
         "exchangePyramid_1": [[251, 3]],
         "exchangePyramid_2": [[251, 1]],
         "exchangePyramid_3": [[251, 2]],
         "pyramidMan": [[252, 30]],
         "exchangeAnt_0": [[253, 2]],
         "exchangeAnt_1": [[253, 3]],
         "exchangeAnt_2": [[253, 1]],
         "antSoldier1": [[254, 30]],
         "antSoldier2": [[254, 30]],
         "antSoldier3": [[254, 30]],
         "exchangeDinosaur_0": [[311, 4], [312, 2]],
         "exchangeDinosaur_1": [[311, 2], [312, 1]],
         "exchangeDinosaur_2": [[311, 4], [312, 3]],
         "exchangeDinosaur_3": [[311, 10]],
         "exchangeDinosaur_4": [[311, 8], [312, 3]],
         "littleDinosaur": [[312, 30]]
      };

      public const HAS:Object = {
         "exchangeIcePalace_0": 249, "exchangeIcePalace_1": 250, "exchangeIcePalace_2": 251, "exchangeIcePalace_3": 252,
         "exchangePyramid_0": 337, "exchangePyramid_1": 338, "exchangePyramid_2": 339, "exchangePyramid_3": 340,
         "exchangeAnt_0": 430, "exchangeAnt_1": 431, "exchangeAnt_2": 432,
         "exchangeDinosaur_0": 522, "exchangeDinosaur_1": 520, "exchangeDinosaur_2": 521, "exchangeDinosaur_3": 518,
         "exchangeDinosaur_4": 519
      };

      public const EXCHANGE_ID:Object = {
         "exchangeIcePalace_0": 46, "exchangeIcePalace_1": 43, "exchangeIcePalace_2": 44, "exchangeIcePalace_3": 45,
         "mckushite": 47, "mcyouya": 275,
         "exchangePyramid_0": 51, "exchangePyramid_1": 48, "exchangePyramid_2": 49, "exchangePyramid_3": 50,
         "pyramidMan": 52,
         "exchangeAnt_0": 55, "exchangeAnt_1": 53, "exchangeAnt_2": 54,
         "antSoldier1": 56, "antSoldier2": 57, "antSoldier3": 307,
         "exchangeDinosaur_0": 81, "exchangeDinosaur_1": 79, "exchangeDinosaur_2": 80, "exchangeDinosaur_3": 77,
         "exchangeDinosaur_4": 78, "littleDinosaur": 82
      };

      public const RESULT_MAP:Object = {
         46: [0, 249, 1], 43: [0, 250, 1], 44: [0, 251, 1], 45: [0, 252, 1],
         47: [102, 463, 1], 275: [102, 726, 1],
         51: [0, 337, 1], 48: [0, 338, 1], 49: [0, 339, 1], 50: [0, 340, 1], 52: [102, 238, 1],
         55: [0, 430, 1], 53: [0, 431, 1], 54: [0, 432, 1],
         56: [102, 220, 1], 57: [102, 221, 1], 307: [102, 115, 1],
         81: [0, 522, 1], 79: [0, 520, 1], 80: [0, 521, 1], 77: [0, 518, 1], 78: [0, 519, 1], 82: [102, 406, 1]
      };

      /** Buttons that may be pressed now (each panel's own map: PanalManager greys the others). */
      public var CAN:Object = {};

      public function ExchangeMap()
      {
         super();
         for (var k:String in EXCHANGE_ID) CAN[k] = true;
      }
   }
}
