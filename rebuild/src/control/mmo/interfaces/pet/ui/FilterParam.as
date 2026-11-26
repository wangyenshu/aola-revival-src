package mmo.interfaces.pet.ui
{
   import mmo.interfaces.callback.FunCallInfo;

   /**
    * REVIVAL. The later interfaces' FilterParam: which 亚比 a choice may take (the filter, applied to a
    * PetBriefInfo), how many at most and at least (艾恩's 进化, 辉刃艾恩's 神兵合体).
    */
   public class FilterParam
   {
      private var _filter:FunCallInfo;
      private var _maxCount:int;
      private var _minCount:int;
      private var _isSystemStrengthen:Boolean;

      public function FilterParam(filter:FunCallInfo, maxCount:int, minCount:int, isSystemStrengthen:Boolean = false)
      {
         _filter = filter;
         _maxCount = maxCount;
         _minCount = minCount;
         _isSystemStrengthen = isSystemStrengthen;
      }

      public function get filter():FunCallInfo { return _filter; }
      public function get maxCount():int { return _maxCount; }
      public function get minCount():int { return _minCount; }
      public function get isSystemStrengthen():Boolean { return _isSystemStrengthen; }
   }
}
