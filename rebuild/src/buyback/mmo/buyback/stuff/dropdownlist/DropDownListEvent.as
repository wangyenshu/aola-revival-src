package mmo.buyback.stuff.dropdownlist
{
   import flash.events.Event;
   
   public class DropDownListEvent extends Event
   {
      
      public static const SELECT_CHANGED:String = "onSelectChanged";
      
      private var _params:Object;
      
      public function DropDownListEvent(param1:String, param2:Object = null)
      {
         super(param1);
         this._params = param2;
      }
      
      public function get params() : Object
      {
         return this._params;
      }
      
      override public function clone() : Event
      {
         return new DropDownListEvent(type,this._params);
      }
   }
}

