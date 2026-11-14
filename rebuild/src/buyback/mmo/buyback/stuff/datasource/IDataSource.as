package mmo.buyback.stuff.datasource
{
   import flash.display.DisplayObject;
   import mmo.interfaces.IDispose;
   import mmo.interfaces.material.UserMaterial;
   
   public interface IDataSource extends IDispose
   {
      
      function get subTypes() : Array;
      
      function getItemsByType(param1:int) : Array;
      
      function getView(param1:UserMaterial, param2:Function = null, param3:* = null) : DisplayObject;
      
      function getTipsTitle(param1:UserMaterial) : String;
      
      function getDescription(param1:UserMaterial) : String;
   }
}

