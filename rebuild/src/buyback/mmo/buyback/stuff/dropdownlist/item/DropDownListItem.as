package mmo.buyback.stuff.dropdownlist.item
{
   import flash.display.MovieClip;
   import flash.events.MouseEvent;
   import flash.text.TextField;
   import mmo.buyback.stuff.dropdownlist.DropDownListEvent;
   
   public class DropDownListItem extends DropDownListClickableItem
   {
      
      private var _data:Object;
      
      public function DropDownListItem(param1:String, param2:Object)
      {
         super();
         this._data = param2;
         var _loc3_:MovieClip = new SpeciesItemUI();
         var _loc4_:TextField = _loc3_.getChildByName("txt") as TextField;
         _loc4_.text = param1;
         setButton(_loc3_);
      }
      
      override protected function onMouseClickThis(param1:MouseEvent) : void
      {
         param1.stopImmediatePropagation();
         var _loc2_:TextField = this._button.getChildByName("txt") as TextField;
         var _loc3_:Object = {};
         _loc3_["text"] = _loc2_.text;
         _loc3_["data"] = this._data;
         var _loc4_:DropDownListEvent = new DropDownListEvent(DropDownListEvent.SELECT_CHANGED,_loc3_);
         this.dispatchEvent(_loc4_);
      }
   }
}

